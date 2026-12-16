import {spawn as processSpawn} from "child_process";
import {SpawnOptions} from "../types/SpawnOptions";


export const runProcess = async (command: string, args: string[], options: SpawnOptions, shell: boolean): Promise<void> => {
    const {
        stdin = process.stdin,
        stdout = process.stdout,
        stderr = process.stderr
    } = options;

    const [stdinFd, stdoutFd, stderrFd] = [stdin, stdout, stderr].map((stream) => {
        return "fd" in stream && typeof stream.fd === "number" ? stream.fd : "pipe";
    });

    const child = processSpawn(command, args, {
        stdio: [stdinFd, stdoutFd, stderrFd],
        shell
    });

    if(child.stdin) {
        stdin.pipe(child.stdin);
    }

    if(child.stdout) {
        child.stdout.pipe(stdout, {end: false});
    }

    if(child.stderr) {
        child.stderr.pipe(stderr, {end: false});
    }

    try {
        await new Promise<void>((resolve, reject) => {
            let withError: boolean = false;

            child.on("close", (code) => {
                if(withError) {
                    return;
                }

                if(code !== 0) {
                    reject(new Error(`Process exited with code ${code}`));

                    return;
                }

                resolve();
            });

            child.on("error", (err) => {
                withError = true;
                reject(err);
            });
        });
    }
    finally {
        if(child.stdin) {
            stdin.unpipe(child.stdin);
        }
    }
};
