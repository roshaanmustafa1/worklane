// Shared cPanel hosting caps the account at 100 processes/threads (NPROC).
// Node's default libuv threadpool is 4 threads per process; 2 is enough for
// this API and halves that part of the NPROC cost. This module must be the
// first import in main.ts so the value is set before anything uses the pool.
// An explicit UV_THREADPOOL_SIZE in the environment (e.g. cPanel) still wins.
process.env.UV_THREADPOOL_SIZE ??= "2"
