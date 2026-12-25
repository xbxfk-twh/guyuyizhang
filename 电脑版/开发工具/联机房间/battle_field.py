"""Three-column battle board for shared encounters."""
from collections import deque
from secrets import randbelow

LANES, ROWS = 3, 6
DIRECTIONS = {'forward': (0, 1), 'back': (0, -1), 'left': (-1, 0), 'right': (1, 0)}
ATTACKS = {'attack', 'heavy', 'sure', 'ranged', 'sweep', 'throw'}
ACTIONS = ATTACKS | {'move', 'defend', 'flee', 'rescue'}


def clamp(n, lo, hi):
    return max(lo, min(n, hi))


def cell(p):
    return p['lane'], p['depth']


def gap(a, b):
    return abs(a[0] - b[0]) + abs(a[1] - b[1])


def in_reach(a, b, act, reach, diagonal=False):
    if act == 'sweep' or reach == 1 and diagonal:
        return max(abs(a[0] - b[0]), abs(a[1] - b[1])) == 1
    return gap(a, b) <= reach


def legal(p, occupied):
    return 0 <= p[0] < LANES and 0 <= p[1] < ROWS and p not in occupied


def neighbors(p, occupied):
    return [(p[0] + x, p[1] + y) for x, y in DIRECTIONS.values()
            if legal((p[0] + x, p[1] + y), occupied)]


def approach(actor, target, act, reach, occupied, diagonal=False, posts=None):
    start, end = cell(actor), cell(target)
    queue = deque((p, p) for p in neighbors(start, occupied))
    seen = {start}
    while queue:
        point, first = queue.popleft()
        if point in seen:
            continue
        seen.add(point)
        if (point in posts if posts is not None else in_reach(point, end, act, reach, diagonal)):
            actor.update(lane=first[0], depth=first[1])
            return True
        queue.extend((p, first) for p in neighbors(point, occupied) if p not in seen)
    return False


def create(spec, seat, now):
    depth = (5 if spec['range'] > 1 else 3) if spec.get('formation') else spec['depth']
    return {'spec': spec, 'actors': {}, 'pets': {}, 'enemy': {'lane': 1, 'depth': depth},
            'target': seat, 'ready': now, 'events': [], 'seq': 0, 'turn': 0, 'started': False}


def foes(field):
    return [unit for unit in field.get('units', [field['enemy']]) if unit.get('hp', 1) > 0]


def squad(field, count, hp, maximum):
    """Stable IDs survive gaps in the row. Each target owns its own HP pool."""
    depth = field['enemy']['depth']
    row = depth - 1 if depth == 5 else depth + 1
    field['units'] = [dict(index=n, lane=x, depth=y, hp=hp, max=maximum)
                      for n, (x, y) in enumerate([(1, depth), (0, depth), (2, depth), (1, row), (0, row)][:count])]


def join(field, seat, status, now, formation_depth=None):
    pets = field['pets']
    occupied = {cell(p) for p in field['actors'].values() if not p['escaped']} | {cell(e) for e in foes(field)}
    occupied.update(cell(p) for p in pets.values())
    if seat not in field['actors']:
        if field['spec'].get('formation'):
            rows = (0,1,2,3,4,5) if formation_depth == 0 else (2,1,0,3,4,5)
        else:
            rows = (1,2,0,3,4,5)
        lane, depth = next((x,y) for y in rows for x in (1,0,2) if (x,y) not in occupied)
        field['actors'][seat] = {'lane': lane, 'depth': depth, 'ready': now, 'guard': False,
                                'escaped': False, 'receipts': {}, 'receipt': None}
    actor = field['actors'][seat]
    occupied.add(cell(actor))
    if status and status.get('down') and not actor.get('rescued'):
        actor['down'] = True
        pets.pop(seat, None)
    if actor.get('down'):
        return
    if status and not actor['escaped']:
        kind = status.get('pet')
        if not kind:
            pets.pop(seat, None)
        elif status.get('stance'):
            if seat not in pets:
                free = [(x,y) for y in range(ROWS) for x in range(LANES) if (x,y) not in occupied]
                def rank(point):
                    dy = point[1] - actor['depth']
                    return gap(cell(actor), point) * 4 + abs(dy) + (2 if dy > 0 else 0)
                lane, depth = min(free, key=rank)
                pets[seat] = {'lane':lane, 'depth':depth}
            pets[seat].update(id=kind, guard=status['stance']=='guard')
    if not field['spec'].get('formation') and status and not field['started'] and status['reach'] > 1:
        field['enemy']['depth'] = max(field['enemy']['depth'], 4)


def public(field, seat, now):
    actor = field['actors'].get(seat)
    if not actor:
        return None
    return {'down': [n for n, p in field['actors'].items() if p.get('down')],
            'rescued': [n for n, p in field['actors'].items() if p.get('rescued')],
            'aimedSeat': field.get('aimedSeat'), 'units': field.get('units'),
            'grid': True, 'formation': bool(field['spec'].get('formation')), 'actors': {n: {key:p[key] for key in ('lane','depth')}
            for n,p in field['actors'].items() if not p['escaped'] or n == seat},
            'pets': {n:dict(p) for n,p in field['pets'].items()},
            'targetPet': field.get('targetPet', False),
            'enemy': dict(field['enemy']), 'target': field['target'], 'events': list(field['events']),
            'turn': field['turn'], 'wait': max(0, round((actor['ready'] - now) * 1000)),
            'receipt': actor['receipt'], 'aid': dict(field.get('aid', {'used': 0, 'ready': 0}))}


def move_pet(pet, owner, enemy, occupied):
    if pet['guard']:
        x, y = cell(owner)
        posts = [(x+dx,y-1) for dx in (0,-1,1) if legal((x+dx,y-1),occupied)]
        if not posts:
            posts = [(x+dx,y) for dx in (-1,1) if legal((x+dx,y),occupied)]
        if not posts or cell(pet) in posts:
            return False
        return approach(pet, owner, 'attack', 1, occupied, posts=posts)
    reach = 3 if pet['id']=='cuttle' else 1
    if in_reach(cell(pet),cell(enemy),'attack',reach,True):
        return False
    return approach(pet,enemy,'attack',reach,occupied,True)


def choose_target(field, seats, origin, reach, diagonal):
    units = [(n,False,field['actors'][n]) for n in seats]
    units += [(n,True,p) for n,p in field['pets'].items() if n in seats]
    near = [u for u in units if in_reach(origin,cell(u[2]),'attack',reach,diagonal)]
    if not near:
        return min(units,key=lambda u:gap(origin,cell(u[2])))
    if len(near)==1:
        return near[0]
    weights = []
    for n,is_pet,unit in near:
        distance = 1 if reach==1 else max(1,gap(origin,cell(unit)))
        weights.append((3 if field.get('lastHit')==(n,is_pet) else 1)*60//distance)
    roll = randbelow(sum(weights))
    for unit, weight in zip(near,weights):
        if roll < weight:
            return unit
        roll -= weight
    return near[-1]


def step(field, seat, data, present, now):
    actor = field['actors'][seat]
    operation = data['operation']
    if operation in actor['receipts']:
        actor['receipt'] = actor['receipts'][operation]
        return
    actor['receipt'] = {'operation': operation, 'accepted': False}
    if actor['ready'] > now or actor['escaped'] or actor.get('down'):
        return
    act, speed, reach = data['moveAction'], data['speed'], data['reach']
    diagonal = bool(field['spec'].get('formation'))
    living = foes(field)
    if not living:
        return
    chosen = data.get('targetIndex')
    enemy = next((u for u in living if u.get('index') == chosen), living[0])
    if chosen is not None and 'units' in field and act in ATTACKS and enemy['index'] != chosen:
        return
    start = cell(actor)
    if (act == 'defend' and data.get('shield') is not True) or (act == 'flee' and start[1] != 0):
        return
    allies = {cell(p) for n,p in field['actors'].items() if n != seat and not p['escaped']}
    allies.update(cell(p) for n,p in field['pets'].items() if n!=seat)
    pet = field['pets'].get(seat)
    occupied = allies | {cell(u) for u in living}
    if act == 'rescue':
        partner = field['actors'].get(3 - seat)
        if not partner or not partner.get('down') or 3 - seat not in present:
            return
        partner['down'] = False
        partner['rescued'] = True
    advance = act == 'move' or act in ATTACKS and not in_reach(start, cell(enemy), act, reach, diagonal)
    if act == 'move':
        x, y = DIRECTIONS[data['direction']]
        dest = start[0] + x, start[1] + y
        if not legal(dest, occupied):
            return
        actor.update(lane=dest[0], depth=dest[1])
    elif advance and not approach(actor, enemy, act, reach, occupied, diagonal):
        return
    actor['guard'] = act == 'defend'
    receipt = actor['receipt'] = {'operation': operation, 'accepted': True, 'advance': advance}
    if pet:
        if cell(actor)==cell(pet):
            pet.update(lane=start[0], depth=start[1])
            receipt['petMoved'] = True
        elif act!='flee' and move_pet(pet,actor,enemy,occupied | {cell(actor)}):
            receipt['petMoved'] = True
        allies.add(cell(pet))
    actor['receipts'][operation] = receipt
    if len(actor['receipts']) > 16:
        del actor['receipts'][next(iter(actor['receipts']))]
    actor['ready'] = now + clamp(8 / speed, .35, 2.4)
    field['started'] = True
    field['turn'] += 1

    meter = field.setdefault('aid', {'used': 0, 'ready': 0})
    aid = data.get('aid') if meter['used'] < 2 and meter['ready'] <= field['turn'] else None

    def spend():
        receipt['aided'] = aid
        meter['used'] += 1
        meter['ready'] = field['turn'] + 3

    if aid == 'push' and actor['lane'] == enemy['lane'] and gap(cell(enemy), cell(actor)) <= 2:
        dest = enemy['lane'], enemy['depth'] + (1 if enemy['depth'] > actor['depth'] else -1)
        if legal(dest, occupied | {cell(actor)}):
            enemy['depth'] = dest[1]
            spend()

    # The lift consumes this action. The patient is still under cover for its
    # counterattack, then becomes an ordinary target again on the next step.
    targets = [n for n,p in field['actors'].items()
               if (n == seat or (n in present and act != 'rescue'))
               and not p['escaped'] and not p.get('down')]
    if targets and now >= field['ready']:
        # One enemy acts per beat. A pack advances in order so two players can split its attention.
        live = foes(field)
        enemy = live[field.get('nextUnit', 0) % len(live)]
        field['nextUnit'] = field.get('nextUnit', 0) + 1
        space = allies | {cell(actor)} | {cell(u) for u in live if u is not enemy}
        reach = field['spec']['range']
        origin = cell(enemy)
        target, is_pet, player = choose_target(field, targets, origin, reach, diagonal)
        # The captain signals his shot. An ally with a raised shield can intercept it.
        heavy = False
        aimed_cell = None
        if field.get('captain') and len(targets) > 1:
            aim = field.pop('aimedSeat', None)
            if aim in targets:
                target, heavy = aim, True
                # The shot is aimed at the original tile. An adjacent shield can cross its path
                # even if the shield bearer is standing just outside the captain's range.
                aimed_cell = cell(field['actors'][aim])
                shield = next((n for n in targets if n != aim and field['actors'][n]['guard']
                               and gap(cell(field['actors'][n]), cell(field['actors'][aim])) <= 2), None)
                if shield is not None:
                    target = shield
                player, is_pet = field['actors'][target], False
            elif field['seq'] % 3 == 1 and act != 'flee' and in_reach(
                    origin, cell(field['actors'][target]), 'attack', reach, diagonal):
                field['aimedSeat'] = target
                field['target'], field['targetPet'] = target, False
                field['ready'] = now + 1.8
                return
        field['target'] = target
        field['targetPet'] = is_pet
        if not in_reach(cell(enemy), aimed_cell or cell(player), 'attack', reach, diagonal):
            if aid == 'block' and gap(origin, cell(actor)) <= 2:
                spend()
            else:
                approach(enemy, player, 'attack', reach, space, diagonal)
        elif aid == 'ink' and reach > 1 and in_reach(origin, cell(actor), 'attack', reach, diagonal):
            spend()
        else:
            field['seq'] += 1
            event = {'seq':field['seq'], 'target':target, 'guard':player['guard']}
            if heavy:
                event['volley'] = True
            if 'index' in enemy:
                event['unit'] = enemy['index']
            if is_pet:
                event['pet'] = player['id']
                event['guard'] = False
            if not is_pet and aid == 'guard' and target == seat and actor['depth'] == 0:
                event['aidGuard'] = True
                spend()
            field['events'].append(event)
            field['events'] = field['events'][-16:]
            if not is_pet:
                player['guard'] = False
        field['ready'] = now + clamp(8 / field['spec']['speed'], .35, 2.4)

    if act == 'flee':
        odds = clamp(.5 + (speed - field['spec']['speed']) * .05, 0, .9)
        receipt['retreat'] = data.get('smoke') is True or randbelow(10000) < round(10000 * odds)
        actor['escaped'] = receipt['retreat']
        if actor['escaped']:
            field['pets'].pop(seat,None)
        if actor['escaped'] and field['target'] == seat:
            field['targetPet'] = False
            field['target'] = next((n for n in targets if n != seat), None)
