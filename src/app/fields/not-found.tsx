import Link from "next/link";

export default function FieldNotFound() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Field not found</h1>
      <p className="mt-4">
        This field does not exist or is not yours.{" "}
        <Link href="/fields" className="text-green-800 underline">
          Back to my fields
        </Link>
      </p>
    </>
  );
}
