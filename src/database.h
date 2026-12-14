#pragma once
#include <pqxx/pqxx>
#include <mutex>
#include <string>

class Database {
public:
    explicit Database(const std::string& connection_string);
    pqxx::connection& connection();
    std::mutex& mutex();
private:
    pqxx::connection conn_;
    std::mutex mutex_;
};
