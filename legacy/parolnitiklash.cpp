#include <iostream>
#include <string>
#include "userinfo.h"
using namespace std;

void databaseSaqlash();

void parolnitiklash() {
    const int MAX_URINISH = 3;
    string username;
    string maxfiykod;
    string yangiParol;
    int index = -1;


    for (int urinish = 1; urinish <= MAX_URINISH && index == -1; urinish++) {
        cout << "Username kiriting: ";
        cin >> username;
        for (int i = 0; i < foydalanuvchilar.size(); i++) {
            if (foydalanuvchilar[i].username == username) {
                index = i;
                break;
            }
        }
        if (index == -1) cout << "Bunday username topilmadi." << endl;
    }
    if (index == -1) {
        cout << "Urinishlar tugadi." << endl;
        return;
    }


    bool maxfiyTogri = false;
    for (int urinish = 1; urinish <= MAX_URINISH && !maxfiyTogri; urinish++) {
        cout << "Maxfiy kodni kiriting: ";
        cin >> maxfiykod;
        if (foydalanuvchilar[index].maxfiykod == maxfiykod) {
            maxfiyTogri = true;
        } else {
            cout << "Maxfiy kod xato." << endl;
        }
    }
    if (!maxfiyTogri) {
        cout << "Urinishlar tugadi." << endl;
        return;
    }


    cout << "Yangi parolni kiriting: ";
    cin >> yangiParol;
    while (yangiParol.length() < 4) {
        cout << "Parol kamida 4 ta belgidan iborat bo'lishi kerak. Qayta kiriting: ";
        cin >> yangiParol;
    }

    foydalanuvchilar[index].password = yangiParol;
    databaseSaqlash();
    cout << "Parol muvaffaqiyatli o'zgartirildi" << endl;
}
