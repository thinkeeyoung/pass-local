# Windows PowerShell 5.1 with .NET Framework 4.7.2+ or PowerShell 7
$ErrorActionPreference = 'Stop'
function Read-HiddenBytes([string]$Label) {
    $secret = Read-Host $Label -AsSecureString
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
    try {
        $value = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
        return ,([Text.Encoding]::UTF8.GetBytes($value))
    } finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
        $secret.Dispose()
    }
}
$masterBytes = Read-HiddenBytes 'Master'
$saltBytes = Read-HiddenBytes 'Salt'
try {
    if ([Environment]::Version.Major -ge 6 -and $PSVersionTable.PSEdition -eq 'Core') {
        [Convert]::ToBase64String([Security.Cryptography.Rfc2898DeriveBytes]::Pbkdf2($masterBytes,$saltBytes,600000,[Security.Cryptography.HashAlgorithmName]::SHA256,15))
    } elseif ($saltBytes.Length -lt 8) {
        # Legacy .NET rejects short salts. Use the Windows CNG PBKDF2 API.
        if ($env:OS -ne 'Windows_NT') { throw 'Use Python recovery for short salts on non-Windows.' }
        if (-not ('NativeKdf' -as [type])) {
            Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class NativeKdf {
 [DllImport("bcrypt.dll",CharSet=CharSet.Unicode)]
 static extern int BCryptOpenAlgorithmProvider(out IntPtr handle,string name,string impl,uint flags);
 [DllImport("bcrypt.dll")]
 static extern int BCryptDeriveKeyPBKDF2(IntPtr handle,byte[] pwd,int plen,byte[] salt,int slen,ulong count,[Out] byte[] output,int size,uint flags);
 [DllImport("bcrypt.dll")]
 static extern int BCryptCloseAlgorithmProvider(IntPtr handle,uint flags);
 public static byte[] Derive(byte[] pwd,byte[] salt) {
  IntPtr h;
  if(BCryptOpenAlgorithmProvider(out h,"SHA256",null,8)!=0) throw new Exception();
  try {
   byte[] output=new byte[15];
   if(BCryptDeriveKeyPBKDF2(h,pwd,pwd.Length,salt,salt.Length,600000,output,15,0)!=0) throw new Exception();
   return output;
  } finally { BCryptCloseAlgorithmProvider(h,0); }
 }
}
'@
        }
        [Convert]::ToBase64String([NativeKdf]::Derive($masterBytes,$saltBytes))
    } else {
        $kdf = [Security.Cryptography.Rfc2898DeriveBytes]::new($masterBytes,$saltBytes,600000,[Security.Cryptography.HashAlgorithmName]::SHA256)
        try { [Convert]::ToBase64String($kdf.GetBytes(15)) } finally { $kdf.Dispose() }
    }
} finally {
    [Array]::Clear($masterBytes,0,$masterBytes.Length)
    [Array]::Clear($saltBytes,0,$saltBytes.Length)
}
