#include "auth_service.h"
#include "database.h"
#include "crow.h"
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <iterator>
#include <string>

static std::string env(const char* key, const char* fallback="") { const char* v=std::getenv(key); return v? v:fallback; }
static std::string read_file(const std::string& path) { std::ifstream f(path, std::ios::binary); if(!f) return {}; return {std::istreambuf_iterator<char>(f),{}}; }
static crow::response json_response(int status, bool ok, const std::string& message) {
 crow::json::wvalue body; body["success"]=ok; body["message"]=message; crow::response r(status,body); r.set_header("Content-Type","application/json; charset=utf-8"); return r;
}
int main(){
 try {
  const std::string dburl=env("DATABASE_URL"); if(dburl.empty()) throw std::runtime_error("DATABASE_URL environment variable is missing");
  Database db(dburl); AuthService auth(db); crow::SimpleApp app;
  CROW_ROUTE(app,"/").methods(crow::HTTPMethod::GET)([]{ auto s=read_file("frontend/index.html"); if(s.empty()) return crow::response(500,"Frontend file missing"); crow::response r(s); r.set_header("Content-Type","text/html; charset=utf-8"); return r; });
  CROW_ROUTE(app,"/style.css").methods(crow::HTTPMethod::GET)([]{ auto s=read_file("frontend/style.css"); crow::response r(s); r.set_header("Content-Type","text/css; charset=utf-8"); return r; });
  CROW_ROUTE(app,"/app.js").methods(crow::HTTPMethod::GET)([]{ auto s=read_file("frontend/app.js"); crow::response r(s); r.set_header("Content-Type","application/javascript; charset=utf-8"); return r; });
  CROW_ROUTE(app,"/api/health").methods(crow::HTTPMethod::GET)([]{ return json_response(200,true,"SecureAuth API ishlayapti"); });
  CROW_ROUTE(app,"/api/register").methods(crow::HTTPMethod::POST)([&auth](const crow::request& req){ auto b=crow::json::load(req.body); if(!b||!b.has("username")||!b.has("password")||!b.has("secret_code")) return json_response(400,false,"Barcha maydonlarni to'ldiring."); std::string m; bool ok=auth.register_user(b["username"].s(),b["password"].s(),b["secret_code"].s(),m); return json_response(ok?201:400,ok,m); });
  CROW_ROUTE(app,"/api/login").methods(crow::HTTPMethod::POST)([&auth](const crow::request& req){ auto b=crow::json::load(req.body); if(!b||!b.has("username")||!b.has("password")) return json_response(400,false,"Username va parol kerak."); std::string m; bool ok=auth.login_user(b["username"].s(),b["password"].s(),m); return json_response(ok?200:401,ok,m); });
  CROW_ROUTE(app,"/api/password/reset").methods(crow::HTTPMethod::POST)([&auth](const crow::request& req){ auto b=crow::json::load(req.body); if(!b||!b.has("username")||!b.has("secret_code")||!b.has("new_password")) return json_response(400,false,"Barcha maydonlarni to'ldiring."); std::string m; bool ok=auth.reset_password(b["username"].s(),b["secret_code"].s(),b["new_password"].s(),m); return json_response(ok?200:400,ok,m); });
  const int port=std::stoi(env("PORT","10000")); app.port(static_cast<uint16_t>(port)).bindaddr("0.0.0.0").multithreaded().run();
 } catch(const std::exception& e){ std::cerr<<"Server error: "<<e.what()<<'\n'; return 1; }
}
