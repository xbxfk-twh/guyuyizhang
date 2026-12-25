"""Shared shelter and two-seat consent. Durable outcomes, transient offers."""
import json

COST = {'wood': 8, 'thatch': 6}
VOTE_TTL = 30


def shelter_unlocked(state):
    # Preserve any materials already committed by older rooms.
    return bool(state.get('metCompanion') or state.get('roof'))


def met_companion(run):
    if not run:
        return False
    flags = run.get('flags')
    if isinstance(flags, dict) and flags.get('metWildCompanion') is True and run['day'] >= 3:
        return True
    pets = run.get('companions')
    return isinstance(pets, dict) and any(
        isinstance(pets.get(key), dict) and any(pets[key].get(k) is True for k in ('helped', 'built', 'joined'))
        for key in ('crab', 'dog', 'cuttle', 'shrew'))


def progress(state):
    totals = {item: sum(state.get('roof', {}).get(item, [0, 0])) for item in COST}
    return {item: COST[item] - given for item, given in totals.items()}


def contribute(state, number, item, delta, require):
    require(shelter_unlocked(state), '先去看看野外的小动物吧。')
    require(item in COST and delta < 0, '这里只能交付修屋材料。')
    require(-delta <= progress(state)[item], '队友已经交过一部分，请按剩余用量再交。')
    state.setdefault('roof', {}).setdefault(item, [0, 0])[number - 1] -= delta


def remember_work(state, number, data, minute):
    # One receipt per seat, derived from the accepted transfer and room clock.
    if data.get('purpose') == 'roof':
        kind = 'build' if any(progress(state).values()) else 'finish'
    else:
        kind = 'take' if data['delta'] > 0 else 'store'
    state.setdefault('lastWork', {})[str(number)] = {
        'day': 1 + int(minute // 1440), 'kind': kind,
        'item': data['item'], 'qty': abs(data['delta'])}


def portrait(state, number):
    remaining = progress(state)
    by = state.get('roof', {})
    return {'unlocked': shelter_unlocked(state), 'cost': COST, 'left': remaining, 'complete': not any(remaining.values()),
            'peerWork': state.get('lastWork', {}).get(str(3-number)),
            'mine': {item: by.get(item, [0, 0])[number - 1] for item in COST}}


def night(db, state, seat, action, data, presence, votes, at, ttl, world, require):
    code, number = seat['code'], seat['seat']
    previous = state.get('night', {})
    seq = previous.get('seq', 0)
    waiting = votes.get(code, {})
    for who, vote in list(waiting.items()):
        here = presence.get((code, who))
        if (not here or at - here[0] >= ttl or at - vote['at'] >= VOTE_TTL or
                here[1]['scene'] != 'camp' or here[1]['work'] or here[1]['encounter']):
            waiting.pop(who)
    if action == 'night':
        choice, expected = data.get('choice'), data.get('after')
        require(choice in ('sleep', 'watch', 'cancel') and type(expected) is int and 0 <= expected <= seq,
                '请重新查看营地状态。')
        if expected == seq:
            if choice == 'cancel':
                waiting.pop(number, None)
            else:
                here = presence.get((code, number))
                require(here and here[1]['scene'] == 'camp' and not here[1]['work'] and not here[1]['encounter'],
                        '请先回到营地。')
                body = json.loads(seat['save'] or '{}')
                require(body.get('_runId') and body.get('scene') == 'camp' and
                        not any(body.get(key) for key in ('death', 'ending', 'combat')),
                        '请先保存当前营地进度。')
                if previous.get('runs', {}).get(str(number)) == body['_runId']:
                    require(body.get('roomNight', 0) >= seq, '请先等上一夜结算。')
                waiting[number] = {'choice': choice, 'at': at, 'run': body['_runId']}
                if len(waiting) == 2:
                    seq += 1
                    start = int(world[0])
                    previous = state['night'] = {
                        'seq': seq, 'start': start,
                        'runs': {str(k): v['run'] for k, v in waiting.items()},
                        'choices': {str(k): v['choice'] for k, v in waiting.items()},
                        'shelter': not any(progress(state).values())}
                    db.execute('UPDATE room_v2 SET camp=? WHERE code=?', (json.dumps(state), code))
                    world[0] += 480
                    waiting.clear()
    if waiting:
        votes[code] = waiting
    else:
        votes.pop(code, None)
    result = {'seq': seq, 'mine': waiting.get(number, {}).get('choice'),
              'peer': waiting.get(3 - number, {}).get('choice')}
    if seq:
        result['receipt'] = {'seq': seq, 'start': previous['start'],
                             'run': previous['runs'][str(number)],
                             'choice': previous['choices'][str(number)],
                             'covered': previous['choices'][str(3-number)] == 'watch',
                             'shelter': previous['shelter']}
    return result
