#ifndef USER_INFO_H
#define USER_INFO_H
#include <string>
#include <vector>

using namespace std;
struct user {
    string username;
    string password;
    string maxfiykod;
};
extern vector<user> foydalanuvchilar;
#endif