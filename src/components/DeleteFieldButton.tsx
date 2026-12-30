"use client";

export default function DeleteFieldButton({
  action,
}: {
  action: () => Promise<void>;
}) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!confirm("Delete this field? This cannot be undone.")) {
          event.preventDefault();
        }
      }}
    >
      <button
        type="submit"
        className="cursor-pointer rounded border border-red-700 px-4 py-2 font-medium text-red-700 hover:bg-red-50"
      >
        Delete
      </button>
    </form>
  );
}
