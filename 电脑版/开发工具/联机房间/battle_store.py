"""Durable encounters. Only presence and short input cooldowns are ephemeral."""
import json


def install(db):
    db.execute('''CREATE TABLE IF NOT EXISTS battle_v2(
        code TEXT NOT NULL REFERENCES room_v2(code), id TEXT NOT NULL, epoch TEXT NOT NULL,
        snapshot TEXT NOT NULL, PRIMARY KEY(code, id))''')


def load(db, code, identity, epoch, now):
    if not identity:
        return None
    row = db.execute('SELECT epoch,snapshot FROM battle_v2 WHERE code=? AND id=?',
                     (code, identity)).fetchone()
    if not row:
        return None
    fight = json.loads(row['snapshot'])
    fight['members'] = set(fight['members'])
    fight['place'] = tuple(fight['place'])
    fight['hits'] = {int(k):v for k,v in fight['hits'].items()}
    field = fight['field']
    if field:
        for key in ('actors','pets'):
            field[key] = {int(k):v for k,v in field[key].items()}
        if field.get('lastHit'):
            field['lastHit'] = tuple(field['lastHit'])
        # A new process has a new monotonic clock. Do not replay strikes or cross epochs.
        if row['epoch'] != epoch:
            field['ready'] = now
            for actor in field['actors'].values():
                actor['ready'] = now
    return fight


def store(db, code, fight, epoch):
    raw = json.dumps({**fight,'members':sorted(fight['members'])},separators=(',',':'))
    written = db.execute('''INSERT INTO battle_v2(code,id,epoch,snapshot) VALUES (?,?,?,?)
        ON CONFLICT(code,id) DO UPDATE SET epoch=excluded.epoch,snapshot=excluded.snapshot
        WHERE epoch<>excluded.epoch OR snapshot<>excluded.snapshot''',
        (code,fight['id'],epoch,raw)).rowcount
    if not written:
        return
    history = db.execute('SELECT id FROM battle_v2 WHERE code=? ORDER BY rowid DESC LIMIT -1 OFFSET 24',
                         (code,)).fetchall()
    if not history:
        return
    keep = {fight['id']}
    # An offline seat may still be fighting an earlier fight than its teammate.
    for row in db.execute('SELECT save FROM seat_v2 WHERE code=? AND save IS NOT NULL',(code,)):
        combat = json.loads(row['save']).get('combat')
        encounter = combat.get('roomEncounter') if isinstance(combat,dict) else None
        if isinstance(encounter,dict) and isinstance(encounter.get('id'),str):
            keep.add(encounter['id'])
    db.executemany('DELETE FROM battle_v2 WHERE code=? AND id=?',
                   [(code,r['id']) for r in history if r['id'] not in keep])
