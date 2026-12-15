
#include "auth_service.h"
#include "database.h"
#include "crow.h"

#include <cstdlib>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <iterator>
#include <stdexcept>
#include <string>

static const std::string FRONTEND_ORIGIN =
    "https://kendos11.github.io";

// Environment variables
static std::string env(
    const char* key,
    const char* fallback = ""
) {
    const char* value = std::getenv(key);
    return value ? value : fallback;
}

// Read file
static std::string read_file(const std::string& path) {
    std::ifstream file(path, std::ios::binary);

    if (!file) {
        return {};
    }

    return {
        std::istreambuf_iterator<char>(file),
        std::istreambuf_iterator<char>()
    };
}

// Add CORS headers
static void add_cors_headers(crow::response& res) {
    res.set_header(
        "Access-Control-Allow-Origin",
        FRONTEND_ORIGIN
    );

    res.set_header(
        "Access-Control-Allow-Methods",
        "GET, POST, OPTIONS"
    );

    res.set_header(
        "Access-Control-Allow-Headers",
        "Content-Type"
    );

    res.set_header(
        "Access-Control-Max-Age",
        "86400"
    );

    res.set_header("Vary", "Origin");
}

// CORS middleware
struct CorsMiddleware {
    struct context {};

    void before_handle(
        crow::request& req,
        crow::response& res,
        context& ctx
    ) {
        if (req.method == crow::HTTPMethod::OPTIONS) {
            add_cors_headers(res);
            res.code = 204;
            res.end();
        }
    }

    void after_handle(
        crow::request& req,
        crow::response& res,
        context& ctx
    ) {
        add_cors_headers(res);
    }
};

// JSON response
static crow::response json_response(
    int status,
    bool success,
    const std::string& message
) {
    crow::json::wvalue body;

    body["success"] = success;
    body["message"] = message;

    crow::response res(status, body.dump());

    res.set_header(
        "Content-Type",
        "application/json; charset=utf-8"
    );

    add_cors_headers(res);

    return res;
}

int main() {
    try {
        // Database connection
        const std::string dburl = env("DATABASE_URL");

        if (dburl.empty()) {
            throw std::runtime_error(
                "DATABASE_URL environment variable is missing"
            );
        }

        Database db(dburl);
        AuthService auth(db);

        // Crow application with CORS middleware
        crow::App<CorsMiddleware> app;

        // Frontend HTML
        CROW_ROUTE(app, "/")
        .methods(crow::HTTPMethod::GET)
        ([] {
            auto content = read_file("frontend/index.html");

            if (content.empty()) {
                return crow::response(
                    500,
                    "Frontend file missing"
                );
            }

            crow::response res(content);

            res.set_header(
                "Content-Type",
                "text/html; charset=utf-8"
            );

            return res;
        });

        // CSS
        CROW_ROUTE(app, "/style.css")
        .methods(crow::HTTPMethod::GET)
        ([] {
            auto content = read_file("frontend/style.css");

            crow::response res(content);

            res.set_header(
                "Content-Type",
                "text/css; charset=utf-8"
            );

            return res;
        });

        // JavaScript
        CROW_ROUTE(app, "/app.js")
        .methods(crow::HTTPMethod::GET)
        ([] {
            auto content = read_file("frontend/app.js");

            crow::response res(content);

            res.set_header(
                "Content-Type",
                "application/javascript; charset=utf-8"
            );

            return res;
        });

        // Health check
        CROW_ROUTE(app, "/api/health")
        .methods(crow::HTTPMethod::GET)
        ([] {
            return json_response(
                200,
                true,
                "SecureAuth API ishlayapti"
            );
        });

        // REGISTER
        CROW_ROUTE(app, "/api/register")
        .methods(crow::HTTPMethod::POST)
        ([&auth](const crow::request& req) {
            auto body = crow::json::load(req.body);

            if (
                !body ||
                !body.has("username") ||
                !body.has("password") ||
                !body.has("secret_code")
            ) {
                return json_response(
                    400,
                    false,
                    "Barcha maydonlarni to'ldiring."
                );
            }

            std::string message;

            bool success = auth.register_user(
                body["username"].s(),
                body["password"].s(),
                body["secret_code"].s(),
                message
            );

            return json_response(
                success ? 201 : 400,
                success,
                message
            );
        });

        // LOGIN
        CROW_ROUTE(app, "/api/login")
        .methods(crow::HTTPMethod::POST)
        ([&auth](const crow::request& req) {
            auto body = crow::json::load(req.body);

            if (
                !body ||
                !body.has("username") ||
                !body.has("password")
            ) {
                return json_response(
                    400,
                    false,
                    "Username va parol kerak."
                );
            }

            std::string message;

            bool success = auth.login_user(
                body["username"].s(),
                body["password"].s(),
                message
            );

            return json_response(
                success ? 200 : 401,
                success,
                message
            );
        });

        // PASSWORD RESET
        CROW_ROUTE(app, "/api/password/reset")
        .methods(crow::HTTPMethod::POST)
        ([&auth](const crow::request& req) {
            auto body = crow::json::load(req.body);

            if (
                !body ||
                !body.has("username") ||
                !body.has("secret_code") ||
                !body.has("new_password")
            ) {
                return json_response(
                    400,
                    false,
                    "Barcha maydonlarni to'ldiring."
                );
            }

            std::string message;

            bool success = auth.reset_password(
                body["username"].s(),
                body["secret_code"].s(),
                body["new_password"].s(),
                message
            );

            return json_response(
                success ? 200 : 400,
                success,
                message
            );
        });

        // Start server
        const int port = std::stoi(
            env("PORT", "10000")
        );

        app.port(static_cast<uint16_t>(port))
           .bindaddr("0.0.0.0")
           .multithreaded()
           .run();
    }
    catch (const std::exception& error) {
        std::cerr
            << "Server error: "
            << error.what()
            << '\n';

        return 1;
    }

    return 0;
}
