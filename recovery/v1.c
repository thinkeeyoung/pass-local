// Linux, UTF-8 terminal, OpenSSL 3
#include <openssl/evp.h>
#include <openssl/crypto.h>
#include <stdio.h>
#include <stdlib.h>
#include <termios.h>
#include <unistd.h>
#include <limits.h>
static int read_field(const char *prompt,char **buf) {
    size_t cap = 0;
    fprintf(stderr,"%s",prompt);
    ssize_t n = getline(buf,&cap,stdin);
    fprintf(stderr,"\n");
    if(n<=0 || n>INT_MAX || (*buf)[n-1]!='\n') return -1;
    return (int)n-1;
}
int main(void) {
    struct termios old,quiet;
    if(tcgetattr(STDIN_FILENO,&old)) return 1;
    quiet=old;
    quiet.c_lflag &= ~ECHO;
    if(tcsetattr(STDIN_FILENO,TCSANOW,&quiet)) return 1;
    char *m=NULL,*s=NULL;
    int ml=read_field("Master: ",&m);
    int sl=read_field("Salt: ",&s);
    if(tcsetattr(STDIN_FILENO,TCSANOW,&old) || ml<=0 || sl<=0 || ml>=4095 || sl>=4095) return 1;
    unsigned char key[15],result[21];
    int ok=PKCS5_PBKDF2_HMAC(m,ml,(unsigned char*)s,sl,600000,EVP_sha256(),15,key);
    OPENSSL_cleanse(m,ml); OPENSSL_cleanse(s,sl);
    free(m); free(s);
    if(!ok || EVP_EncodeBlock(result,key,15)!=20) return 1;
    puts((char*)result);
    OPENSSL_cleanse(key,15);
    OPENSSL_cleanse(result,21);
    return 0;
}
