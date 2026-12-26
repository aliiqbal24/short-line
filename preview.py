"""One-computer review. Closing the process clears the railway."""
from station import HTTP, Server
import webbrowser
with Server(('127.0.0.1',0),HTTP) as server:
    address=f'http://127.0.0.1:{server.server_port}/?tour'
    print('Short Line ·',address,'· Ctrl+C to close',flush=True)
    webbrowser.open(address)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
