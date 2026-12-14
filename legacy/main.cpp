#include <iostream>
using namespace std;
void royhatdanotish();
void login();
void databaseYuklash();
void royxatniKorsat();
void parolnitiklash();

int main() {
    int n;
    databaseYuklash();

do {
    cout << "\nAmalni tanlang" << endl;
    cout << "1 - Ro'yxatdan o'tish" << endl;
    cout << "2 - Tizimga kirish" << endl;
    cout << "3 - Parolni tiklash" << endl;
    cout << "4 - Chiqish" << endl;

    cin>>n;

    if (n == 1) {
        royhatdanotish();
    } else if (n == 2) {
        login();
    } else if (n == 3) {
        parolnitiklash();
    }else if (n ==4 ) {
        break ;
    }else if (n == 5) {
        royxatniKorsat();
    }else {
        cout << "Bunday amal yo'q!" << endl;
    }
}while (n=4);

    return 0;
}
