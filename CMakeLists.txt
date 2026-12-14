cmake_minimum_required(VERSION 3.24)
project(SecureAuthWeb LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

find_package(Crow CONFIG REQUIRED)
find_package(libpqxx CONFIG REQUIRED)

add_executable(secureauth
    src/main.cpp
    src/database.cpp
    src/auth_service.cpp
)

target_include_directories(secureauth PRIVATE src)
target_link_libraries(secureauth PRIVATE Crow::Crow libpqxx::pqxx)
