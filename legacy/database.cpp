#include <iostream>
#include <fstream>
#include "userinfo.h"

using namespace std;

vector<user> foydalanuvchilar;

void databaseYuklash() {
    ifstream fayl("users.txt");

    if (!fayl.is_open()) {
        return;
    }

    user yangiuser;

    while (fayl >> yangiuser.username
                >> yangiuser.password
                >> yangiuser.maxfiykod) {

        foydalanuvchilar.push_back(yangiuser);
                }

    fayl.close();
}

void databaseSaqlash() {
    ofstream fayl("users.txt");

    if (!fayl.is_open()) {
        cout << "Fayl ochilmadi!" << endl;
        return;
    }

    for (int i = 0; i < foydalanuvchilar.size(); i++) {
        fayl << foydalanuvchilar[i].username << " "
             << foydalanuvchilar[i].password << " "
             << foydalanuvchilar[i].maxfiykod << endl;
    }

    fayl.close();
    cout << "Ma'lumot saqlandi!" << endl;
}

