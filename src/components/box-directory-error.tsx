import { DirectoryHeader } from "@/components/box-directory";
import { LoadError } from "@/components/load-error";

/** Shown when the boxes could not be loaded. */
export function BoxDirectoryError({ message }: { message: string }) {
  return (
    <>
      <DirectoryHeader />
      <LoadError title="The collection could not be loaded" message={message} />
    </>
  );
}
