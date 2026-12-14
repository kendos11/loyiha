#pragma once
#include "database.h"
#include <string>
class AuthService {
public:
    explicit AuthService(Database& db);
    bool register_user(const std::string&, const std::string&, const std::string&, std::string&);
    bool login_user(const std::string&, const std::string&, std::string&);
    bool reset_password(const std::string&, const std::string&, const std::string&, std::string&);
private:
    Database& db_;
    static bool valid_username(const std::string&);
    static bool valid_password(const std::string&);
    static bool valid_secret(const std::string&);
};
