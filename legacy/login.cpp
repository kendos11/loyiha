#include <iostream>
#include "userinfo.h"
using namespace std;

int userniQidir(string username);

void login() {
    const int MAX_URINISH = 3;
    string kiritilganUser;
    string kiritilganParol;
    int index = -1;

    for (int urinish = 1; urinish <= MAX_URINISH; urinish++) {
        cout << "Username kiriting: ";
        cin >> kiritilganUser;
        index = userniQidir(kiritilganUser);
        if (index != -1) break;
        cout << "Username topilmadi." << endl;
    }
    if (index == -1) {
        cout << "Urinishlar tugadi. Menyuga qaytilmoqda." << endl;
        return;
    }

    for (int urinish = 1; urinish <= MAX_URINISH; urinish++) {
        cout << "Parol kiriting: ";
        cin >> kiritilganParol;
        if (foydalanuvchilar[index].password == kiritilganParol) {
       
            cout << "Xush kelibsiz, " << foydalanuvchilar[index].username << "!" << endl;
            return;
        }
        cout << "Parol xato." << endl;
    }
    cout << "Urinishlar tugadi. Parolni unutgan bo'lsangiz, 3 - amalni tanlang." << endl;
}

int userniQidir(string username) {
    for (int i = 0; i < foydalanuvchilar.size(); i++) {
        if (foydalanuvchilar[i].username == username) {
            return i;
        }
    }
    return -1;
}
