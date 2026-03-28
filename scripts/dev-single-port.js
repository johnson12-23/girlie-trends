const { execSync, spawn } = require("node:child_process");

const PORT = 3000;

function freePortOnWindows(port) {
  const command = [
    "$conn = Get-NetTCPConnection -State Listen -LocalPort " + port + " -ErrorAction SilentlyContinue;",
    "if ($conn) {",
    "  $pids = $conn | Select-Object -ExpandProperty OwningProcess -Unique;",
    "  if ($pids) {",
    "    Stop-Process -Id $pids -Force -ErrorAction SilentlyContinue;",
    "    Write-Host ('Freed port " + port + " by stopping PID(s): ' + ($pids -join ','));",
    "  }",
    "} else {",
    "  Write-Host 'Port " + port + " already free.';",
    "}",
  ].join(" ");

  execSync(`powershell -NoProfile -ExecutionPolicy Bypass -Command \"${command}\"`, {
    stdio: "inherit",
  });
}

function startNextDev(port) {
  const nextBin = require.resolve("next/dist/bin/next");

  const child = spawn(process.execPath, [nextBin, "dev", "-p", String(port)], {
    stdio: "inherit",
    env: process.env,
  });

  child.on("exit", (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
      return;
    }
    process.exit(code ?? 0);
  });

  process.on("SIGINT", () => child.kill("SIGINT"));
  process.on("SIGTERM", () => child.kill("SIGTERM"));
}

try {
  if (process.platform === "win32") {
    freePortOnWindows(PORT);
  }
  startNextDev(PORT);
} catch (error) {
  console.error("Failed to prepare single-port dev server:", error);
  process.exit(1);
}
