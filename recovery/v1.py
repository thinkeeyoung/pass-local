import base64
import getpass
import hashlib
import sys
import warnings

warnings.simplefilter('error', getpass.GetPassWarning)
if not sys.stdin.isatty():
    raise SystemExit('Interactive terminal required')
master = getpass.getpass('Master: ').encode('utf-8')
salt = getpass.getpass('Salt: ').encode('utf-8')
print(base64.b64encode(hashlib.pbkdf2_hmac('sha256', master, salt, 600000, 15)).decode('ascii'))
