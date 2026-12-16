import {describe, it, expect, beforeEach} from "@jest/globals";
import {vol} from "memfs";
import {FileSystemManager} from "./FileSystemManager";
import {FileSystemDriver} from "../types/FileSystemDriver";
import {FS_MANAGER_SOURCE_DIR, FS_MANAGER_DESTINATION_DIR} from "../../test/env";


describe("FileSystemManager", (): void => {
    const manager = new FileSystemManager(
        FS_MANAGER_SOURCE_DIR,
        FS_MANAGER_DESTINATION_DIR,
        vol as unknown as FileSystemDriver
    );

    beforeEach((): void => {
        vol.reset();
        vol.fromJSON({
            "file.txt": "file content",
            "dir/nested.txt": "nested content"
        }, FS_MANAGER_SOURCE_DIR);
        vol.mkdirSync(FS_MANAGER_DESTINATION_DIR, {recursive: true});
    });

    it("should create file systems for source and destination", (): void => {
        expect(manager.source.path("file.txt")).toBe(`${FS_MANAGER_SOURCE_DIR}/file.txt`);
        expect(manager.destination.path("file.txt")).toBe(`${FS_MANAGER_DESTINATION_DIR}/file.txt`);
    });

    it("should check existence in destination", (): void => {
        expect(manager.exists("file.txt")).toBe(false);

        vol.writeFileSync(`${FS_MANAGER_DESTINATION_DIR}/file.txt`, "content");

        expect(manager.exists("file.txt")).toBe(true);
    });

    it("should create directory in destination", (): void => {
        manager.mkdir("a/b", {recursive: true});

        expect(vol.existsSync(`${FS_MANAGER_DESTINATION_DIR}/a/b`)).toBe(true);
        expect(vol.existsSync(`${FS_MANAGER_SOURCE_DIR}/a/b`)).toBe(false);
    });

    it("should copy a file through the driver", (): void => {
        manager.copy("file.txt");

        expect(vol.readFileSync(`${FS_MANAGER_DESTINATION_DIR}/file.txt`, "utf8")).toBe("file content");
    });

    it("should copy a directory recursively through the driver", (): void => {
        manager.copy("dir", {recursive: true});

        expect(vol.readFileSync(`${FS_MANAGER_DESTINATION_DIR}/dir/nested.txt`, "utf8")).toBe("nested content");
    });

    it("should copy a file via streams", async (): Promise<void> => {
        await manager.copyFile("file.txt");

        expect(vol.readFileSync(`${FS_MANAGER_DESTINATION_DIR}/file.txt`, "utf8")).toBe("file content");
    });
});
