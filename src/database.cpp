#include "database.h"
#include <stdexcept>

Database::Database(const std::string& connection_string) : conn_(connection_string) {
    if (!conn_.is_open()) throw std::runtime_error("PostgreSQL connection failed");
}
pqxx::connection& Database::connection() { return conn_; }
std::mutex& Database::mutex() { return mutex_; }
