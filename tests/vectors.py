import hashlib, base64, json, subprocess
cases = [
    ('demo','github.com|alice|1'),('demo','github.com|alice|2'),
    (' 密码🎵 ','应用|示例|1'),('12345678','00000000'),
    ('!@#$%^&*+/','  sample | x |1 '), ('e\u0301','site|test|1'),
    ('é','site|test|1'), ('x'*8192,'test|long|1'),('Demo','github.com|alice|1')]
vectors = []
for master,salt in cases:
    raw = hashlib.pbkdf2_hmac('sha256',master.encode(),salt.encode(),600000,15)
    v1 = base64.b64encode(raw).decode()
    vectors.append([master,salt,v1])
assert vectors[0][2] == 'ygUAbHaYS9MAIE1HuXbh'
try:
    from argon2.low_level import hash_secret_raw, Type
except ImportError:
    print('V2 Python check skipped. Install argon2-cffi to enable.')
else:
    for row in vectors:
        raw = hash_secret_raw(row[0].encode(),row[1].encode(),3,65536,1,15,Type.ID)
        row.append(base64.b64encode(raw).decode())
subprocess.run(['node','tests/crypto.cjs'],input=json.dumps(vectors).encode(),check=True)
