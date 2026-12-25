"""Opt-in desktop co-op. Default to this computer. No public hosts or network changes."""
import ipaddress
import os
from pathlib import Path
import socket
import sys
import threading
import webbrowser

from server import WEB, make_server

LOCAL = '127.0.0.1'
LAN = tuple(map(ipaddress.ip_network, ('192.168.0.0/16', '10.0.0.0/8', '172.16.0.0/12')))


def local_addresses():
    rows = socket.getaddrinfo(socket.gethostname(), 8088, socket.AF_INET, socket.SOCK_STREAM)
    return sorted({addr[0] for *_, addr in rows
                   if any(ipaddress.ip_address(addr[0]) in network for network in LAN)})


def choose_host(addresses, ask=input):
    print('回车只在这台电脑上试玩。两台电脑请从下面选择可信局域网的地址。\nPress Enter for this PC only, or select a trusted LAN address for two PCs.')
    print('0  本机试玩 / This PC only')
    for index, ip in enumerate(addresses, 1):
        print(index, ip)
    answer = ask('输入序号 / Choose [0]  > ').strip() or '0'
    if not answer.isdecimal() or len(answer) > 3 or int(answer) > len(addresses):
        raise ValueError('请选择列表中的序号。')
    return [LOCAL, *addresses][int(answer)]


def play(host, db, port=8088, on_ready=None):
    if host != LOCAL and host not in local_addresses():
        raise ValueError('请选择本机或当前电脑的局域网地址。')
    if not (WEB / 'js/ui/steam-controls.js').is_file():
        raise FileNotFoundError('需要从 PC 工程运行。')
    db = Path(db).resolve()
    if db.is_relative_to(WEB.resolve()):
        raise ValueError('房间数据应在游戏文件夹外。')
    db.parent.mkdir(exist_ok=True, parents=True)
    with make_server(host, port, db) as server:
        url = f'http://{host}:{server.server_port}/?coop=1'
        print('\n双人试玩', url, flush=True)
        print('① 房主点「双人联机」创建房间。')
        print('② 另一台电脑用相同地址打开游戏，输入 8 位房间码。' if host != LOCAL else
              '② 本机可用另一个浏览器配置打开相同地址，输入 8 位房间码。')
        print('③ 先从游戏中保存并返回主菜单，再按 Ctrl+C 结束房间。')
        print('下次使用相同浏览器和地址，选「继续房间」。\nOpen the URL above in two browsers and join with the room code. Save and leave before pressing Ctrl+C.')
        if on_ready:
            on_ready(url, server)
        else:
            threading.Timer(.3, webbrowser.open_new, args=(url,)).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print('\n已关闭房间。')


def main(profile="Playtest", port=8088):
    base = Path(os.getenv('LOCALAPPDATA') or Path.home() / '.local' / 'share')
    try:
        host = choose_host(local_addresses())
        play(host, base / 'GuyuYizhang' / profile / 'Rooms' / 'rooms-v2.sqlite3', port=port)
        return 0
    except (OSError, RuntimeError, ValueError) as error:
        print('双人试玩启动失败。', error)
        return 1


if __name__ == '__main__':
    sys.exit(main())
