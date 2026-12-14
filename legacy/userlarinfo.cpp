#include <iostream>
#include "userinfo.h"

using namespace std;

void royxatniKorsat() {
    for (int i = 0; i < foydalanuvchilar.size(); i++) {

        cout << "\nFoydalanuvchi #" << i + 1 << endl;

        cout << "Username: "
             << foydalanuvchilar[i].username << endl;

        cout << "Password: "
             << foydalanuvchilar[i].password << endl;

        cout << "Maxfiy kod: "
             << foydalanuvchilar[i].maxfiykod << endl;
    }
}