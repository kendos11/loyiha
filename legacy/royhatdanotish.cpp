#include <iostream>
#include "userinfo.h"

using namespace std;
void databaseSaqlash();
void royhatdanotish() {
    bool tekshirish = true;
    user yangiuser;
    cout << "Username kiriting: ";
    cin >> yangiuser.username;
    for (int i=0; i<foydalanuvchilar.size(); i++) {
        if (foydalanuvchilar[i].username == yangiuser.username) {
            tekshirish = false;
            break;
        }
    }
    while (tekshirish==false) {
        cout<<"Bu username band iltimos yangi username kiriting: "<<endl;
        cin>>yangiuser.username;
        tekshirish = true;
        for (int i=0; i<foydalanuvchilar.size(); i++) {
            if (foydalanuvchilar[i].username == yangiuser.username) {
                tekshirish = false;
                break;
            }
        }
    }
    cout << "Parol kiriting: ";
    cin >> yangiuser.password;
    while (yangiuser.password.length() < 4) {
        cout << "Parol kamida 4 ta belgidan iborat bo'lishi kerak. Qayta kiriting: ";
        cin >> yangiuser.password;
    }
    cout << "Maxfiy kod kiriting: ";
    cin >> yangiuser.maxfiykod;
    while (yangiuser.maxfiykod.length() < 4) {
        cout << "Maxfiy kod kamida 4 ta belgidan iborat bo'lishi kerak. Qayta kiriting: ";
        cin >> yangiuser.maxfiykod;
    }
    foydalanuvchilar.push_back(yangiuser);
     databaseSaqlash();
}