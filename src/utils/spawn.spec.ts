import {describe, it, expect} from "@jest/globals";
import {PassThrough} from "stream";
import {spawn} from "./spawn";


const collect = (stream: PassThrough): (() => string) => {
    const chunks: Buffer[] = [];

    stream.on("data", (chunk: Buffer) => chunks.push(chunk));

    return () => Buffer.concat(chunks).toString();
};

describe("spawn", (): void => {
    it("should resolve when the process exits with code 0", async (): Promise<void> => {
        await expect(spawn(process.execPath, ["-e", ""], {
            stdin: new PassThrough(),
            stdout: new PassThrough(),
            stderr: new PassThrough()
        })).resolves.toBeUndefined();
    });

    it("should reject when the process exits with a non-zero code", async (): Promise<void> => {
        await expect(spawn(process.execPath, ["-e", "process.exit(3)"], {
            stdin: new PassThrough(),
            stdout: new PassThrough(),
            stderr: new PassThrough()
        })).rejects.toThrow("Process exited with code 3");
    });

    it("should reject when the command does not exist", async (): Promise<void> => {
        await expect(spawn("wocker-test-command-that-does-not-exist", [], {
            stdin: new PassThrough(),
            stdout: new PassThrough(),
            stderr: new PassThrough()
        })).rejects.toThrow("ENOENT");
    });

    it("should write the child's output into the given stdout and stderr", async (): Promise<void> => {
        const stdout = new PassThrough(),
              stderr = new PassThrough(),
              getStdout = collect(stdout),
              getStderr = collect(stderr);

        await spawn(process.execPath, ["-e", "process.stdout.write('out'); process.stderr.write('err');"], {
            stdin: new PassThrough(),
            stdout,
            stderr
        });

        expect(getStdout()).toBe("out");
        expect(getStderr()).toBe("err");
        expect(stdout.writableEnded).toBe(false);
    });

    it("should feed the given stdin into the child", async (): Promise<void> => {
        const stdin = new PassThrough(),
              stdout = new PassThrough(),
              getStdout = collect(stdout);

        stdin.end("hello");

        await spawn(process.execPath, ["-e", "process.stdin.pipe(process.stdout)"], {
            stdin,
            stdout,
            stderr: new PassThrough()
        });

        expect(getStdout()).toBe("hello");
    });
});
