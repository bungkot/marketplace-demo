import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import MessagesPage from "./page";

describe("MessagesPage", () => {
  it("shows a selectable inbox at the Messages route", () => {
    render(<MessagesPage />);

    expect(
      screen.getByRole("heading", { name: "Messages", level: 1 }),
    ).toBeInTheDocument();
    expect(screen.getByText("Select a message to read it.")).toBeInTheDocument();
  });
});
