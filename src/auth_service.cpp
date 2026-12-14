#include "auth_service.h"
#include <pqxx/pqxx>
#include <mutex>
AuthService::AuthService(Database& db) : db_(db) {}
bool AuthService::valid_username(const std::string& s) { return !s.empty() && s.size() <= 50; }
bool AuthService::valid_password(const std::string& s) { return s.size() >= 8 && s.size() <= 200; }
bool AuthService::valid_secret(const std::string& s) { return s.size() >= 6 && s.size() <= 200; }
bool AuthService::register_user(const std::string& u,const std::string& p,const std::string& secret,std::string& msg) {
 if(!valid_username(u)){msg="Username 1-50 belgidan iborat bo'lishi kerak.";return false;}
 if(!valid_password(p)){msg="Parol kamida 8 ta belgidan iborat bo'lishi kerak.";return false;}
 if(!valid_secret(secret)){msg="Maxfiy kod kamida 6 ta belgidan iborat bo'lishi kerak.";return false;}
 try { std::lock_guard<std::mutex> lock(db_.mutex()); pqxx::work tx(db_.connection());
 auto r=tx.exec_params("INSERT INTO users(username,password_hash,secret_code_hash) VALUES($1,crypt($2,gen_salt('bf')),crypt($3,gen_salt('bf'))) ON CONFLICT(username) DO NOTHING RETURNING id",u,p,secret);
 if(r.empty()){tx.abort();msg="Bu username band.";return false;} tx.commit();msg="Ro'yxatdan o'tish muvaffaqiyatli.";return true;
 } catch(const std::exception&){msg="Ma'lumotlar bazasi xatosi.";return false;}
}
bool AuthService::login_user(const std::string& u,const std::string& p,std::string& msg) {
 try { std::lock_guard<std::mutex> lock(db_.mutex()); pqxx::read_transaction tx(db_.connection());
 auto r=tx.exec_params("SELECT id FROM users WHERE username=$1 AND password_hash=crypt($2,password_hash)",u,p);
 if(r.empty()){msg="Username yoki parol noto'g'ri.";return false;} msg="Xush kelibsiz!";return true;
 } catch(const std::exception&){msg="Ma'lumotlar bazasi xatosi.";return false;}
}
bool AuthService::reset_password(const std::string& u,const std::string& secret,const std::string& p,std::string& msg) {
 if(!valid_password(p)){msg="Yangi parol kamida 8 ta belgidan iborat bo'lishi kerak.";return false;}
 try { std::lock_guard<std::mutex> lock(db_.mutex()); pqxx::work tx(db_.connection());
 auto r=tx.exec_params("UPDATE users SET password_hash=crypt($3,gen_salt('bf')) WHERE username=$1 AND secret_code_hash=crypt($2,secret_code_hash) RETURNING id",u,secret,p);
 if(r.empty()){tx.abort();msg="Username yoki maxfiy kod noto'g'ri.";return false;} tx.commit();msg="Parol muvaffaqiyatli o'zgartirildi.";return true;
 } catch(const std::exception&){msg="Ma'lumotlar bazasi xatosi.";return false;}
}
