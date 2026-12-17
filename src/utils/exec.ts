import {PassThrough} from "stream";
import {ExecOptions} from "../types/ExecOptions";
import {runProcess} from "./runProcess";


export const exec = async (command: string, options: ExecOptions = {}): Promise<string> => {
    const {stdout, stderr, ...rest} = options;

    const stdoutChunks: Buffer[] = [],
          stderrChunks: Buffer[] = [];

    const stdoutBuffer = new PassThrough(),
          stderrBuffer = new PassThrough();

    stdoutBuffer.on("data", (chunk: Buffer): void => {
        stdoutChunks.push(chunk);

        if(stdout) {
            stdout.write(chunk);
        }
    });

    stderrBuffer.on("data", (chunk: Buffer): void => {
        stderrChunks.push(chunk);

        if(stderr) {
            stderr.write(chunk);
        }
    });

    try {
        await runProcess(command, [], {
            ...rest,
            stdout: stdoutBuffer,
            stderr: stderrBuffer
        }, true);
    }
    catch(err) {
        const errOutput = Buffer.concat(stderrChunks).toString().trim();

        if(!errOutput) {
            throw err;
        }

        throw new Error(`${(err as Error).message}: ${errOutput}`);
    }

    return Buffer.concat(stdoutChunks).toString().replace(/\n$/, "");
};
