// src/features/users/components/user-form.test.tsx
//
// Testing a react-hook-form form like a user would, with @testing-library +
// user-event. We assert:
//   - validation errors appear for bad input (and block submission),
//   - a valid submit calls the API (MSW) and runs the success callback.
//
// This needs the QueryClient provider (the form uses a mutation), so we use the
// custom `render` from test-utils.

import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@/test/test-utils";
import { UserForm } from "./user-form";

describe("<UserForm />", () => {
  it("shows validation errors and does not submit when invalid", async () => {
    const onCreated = vi.fn();
    const { user } = render(<UserForm onCreated={onCreated} />);

    await user.type(screen.getByLabelText(/name/i), "A"); // too short
    await user.click(screen.getByRole("button", { name: /create user/i }));

    expect(await screen.findByText(/at least 2 characters/i)).toBeInTheDocument();
    expect(onCreated).not.toHaveBeenCalled();
  });

  it("submits valid data and calls onCreated", async () => {
    const onCreated = vi.fn();
    const { user } = render(<UserForm onCreated={onCreated} />);

    await user.type(screen.getByLabelText(/name/i), "Grace Hopper");
    await user.type(screen.getByLabelText(/email/i), "grace@example.com");
    await user.selectOptions(screen.getByLabelText(/role/i), "admin");
    await user.click(screen.getByRole("button", { name: /create user/i }));

    await waitFor(() => expect(onCreated).toHaveBeenCalledTimes(1));
  });
});
