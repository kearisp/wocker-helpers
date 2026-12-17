import {SpawnOptions} from "../types/SpawnOptions";
import {runProcess} from "./runProcess";


export const spawn = async (command: string, args: string[], options: SpawnOptions = {}): Promise<void> => {
    await runProcess(command, args, options, false);
};
