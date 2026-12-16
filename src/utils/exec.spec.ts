import {describe, it, expect} from "@jest/globals";
import {PassThrough} from "stream";
import {exec} from "./exec";


const collect = (stream: PassThrough): (() => string) => {
    const chunks: Buffer[] = [];

    stream.on("data", (chunk: Buffer) => chunks.push(chunk));

    return () => Buffer.concat(chunks).toString();
};

describe("exec", (): void => {
    it("should return the command's output without the trailing newline", async (): Promise<void> => {
        await expect(exec("echo out", {
            stdin: new PassThrough(),
            stderr: new PassThrough()
        })).resolves.toBe("out");
    });

    it("should return an empty string when the command prints nothing", async (): Promise<void> => {
        await expect(exec("true", {
            stdin: new PassThrough(),
            stderr: new PassThrough()
        })).resolves.toBe("");
    });

    it("should also write the output into the given stdout", async (): Promise<void> => {
        const stdout = new PassThrough(),
              getStdout = collect(stdout);

        const res = await exec("echo line1 && echo line2", {
            stdin: new PassThrough(),
            stdout,
            stderr: new PassThrough()
        });

        expect(res).toBe("line1\nline2");
        expect(getStdout()).toBe("line1\nline2\n");
        expect(stdout.writableEnded).toBe(false);
    });

    it("should write stderr into the given stderr and not into the result", async (): Promise<void> => {
        const stderr = new PassThrough(),
              getStderr = collect(stderr);

        const res = await exec("echo out && echo err 1>&2", {
            stdin: new PassThrough(),
            stderr
        });

        expect(res).toBe("out");
        expect(getStderr()).toBe("err\n");
    });

    it("should not fail without a given stderr when the command writes to it", async (): Promise<void> => {
        await expect(exec("echo out && echo err 1>&2", {
            stdin: new PassThrough()
        })).resolves.toBe("out");
    });

    it("should reject when the command exits with a non-zero code", async (): Promise<void> => {
        await expect(exec("exit 3", {
            stdin: new PassThrough()
        })).rejects.toThrow(/^Process exited with code 3$/);
    });

    it("should include stderr in the error when the command fails", async (): Promise<void> => {
        await expect(exec("echo 'something went wrong' 1>&2 && exit 3", {
            stdin: new PassThrough()
        })).rejects.toThrow("Process exited with code 3: something went wrong");
    });

    it("should feed the given stdin into the command", async (): Promise<void> => {
        const stdin = new PassThrough();

        stdin.end("hello");

        await expect(exec("cat", {
            stdin,
            stderr: new PassThrough()
        })).resolves.toBe("hello");
    });

    it("should return output larger than the default exec maxBuffer", async (): Promise<void> => {
        const size = 2 * 1024 * 1024;

        const res = await exec(`${JSON.stringify(process.execPath)} -e "process.stdout.write('a'.repeat(${size}))"`, {
            stdin: new PassThrough(),
            stderr: new PassThrough()
        });

        expect(res.length).toBe(size);
    });
});
