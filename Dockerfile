FROM ubuntu:24.04

ENV DEBIAN_FRONTEND=noninteractive
ENV VCPKG_DISABLE_METRICS=1

# Install the C++ compiler, CMake, Make, Python (required by some vcpkg ports),
# PostgreSQL headers, and the tools needed to bootstrap vcpkg.
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    cmake \
    make \
    git \
    curl \
    zip \
    unzip \
    tar \
    pkg-config \
    python3 \
    python3-venv \
    libpq-dev \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /opt
RUN git clone https://github.com/microsoft/vcpkg.git \
    && ./vcpkg/bootstrap-vcpkg.sh -disableMetrics

ENV VCPKG_ROOT=/opt/vcpkg
ENV CC=/usr/bin/gcc
ENV CXX=/usr/bin/g++

WORKDIR /app
COPY . .

# Use Unix Makefiles so the build does not depend on Ninja being present.
RUN cmake -S . -B build \
    -G "Unix Makefiles" \
    -DCMAKE_TOOLCHAIN_FILE=${VCPKG_ROOT}/scripts/buildsystems/vcpkg.cmake \
    -DCMAKE_BUILD_TYPE=Release \
    && cmake --build build --parallel 2

EXPOSE 10000
CMD ["./build/secureauth"]
