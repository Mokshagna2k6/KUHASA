import React, { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { DropdownSelect } from "../DropdownSelect.jsx";

const OPTIONS = [
  { value: "NDLS", label: "New Delhi (NDLS)" },
  { value: "AGC", label: "Agra Cantt (AGC)" },
  { value: "LKO", label: "Lucknow (LKO)" },
];

function Harness({ initial = "NDLS", disabled = false, onChange = () => {} }) {
  const [value, setValue] = useState(initial);
  return (
    <DropdownSelect
      id="dest"
      ariaLabel="Destination"
      value={value}
      options={OPTIONS}
      disabled={disabled}
      onChange={(next) => {
        onChange(next);
        setValue(next);
      }}
    />
  );
}

describe("DropdownSelect", () => {
  it("opens on click, exposes listbox options, and commits the chosen value", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    const trigger = screen.getByRole("button", { name: "Destination" });
    expect(trigger).toHaveAttribute("aria-haspopup", "listbox");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveTextContent("New Delhi (NDLS)");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const listbox = screen.getByRole("listbox", { name: "Destination" });
    expect(trigger).toHaveAttribute("aria-controls", listbox.id);
    expect(within(listbox).getByRole("option", { name: "New Delhi (NDLS)" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(within(listbox).getByRole("option", { name: "Agra Cantt (AGC)" })).toHaveAttribute(
      "aria-selected",
      "false"
    );

    await user.click(within(listbox).getByRole("option", { name: "Agra Cantt (AGC)" }));
    expect(onChange).toHaveBeenCalledWith("AGC");
    expect(trigger).toHaveTextContent("Agra Cantt (AGC)");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("navigates with the keyboard, activates with Enter, and closes with Escape", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    const trigger = screen.getByRole("button", { name: "Destination" });
    trigger.focus();

    await user.keyboard("{ArrowDown}");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    // Opens on the currently selected option (NDLS).
    expect(trigger).toHaveAttribute("aria-activedescendant", "dest-option-0");

    await user.keyboard("{ArrowDown}");
    expect(trigger).toHaveAttribute("aria-activedescendant", "dest-option-1");
    await user.keyboard("{End}");
    expect(trigger).toHaveAttribute("aria-activedescendant", "dest-option-2");
    await user.keyboard("{Home}");
    expect(trigger).toHaveAttribute("aria-activedescendant", "dest-option-0");
    await user.keyboard("{ArrowUp}");
    // Wraps from the first option to the last.
    expect(trigger).toHaveAttribute("aria-activedescendant", "dest-option-2");

    await user.keyboard("{Escape}");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).not.toHaveAttribute("aria-activedescendant");
    expect(onChange).not.toHaveBeenCalled();
    expect(trigger).toHaveFocus();

    await user.keyboard("{ArrowDown}");
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{Enter}");
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("AGC");
    expect(trigger).toHaveTextContent("Agra Cantt (AGC)");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("selects with Space after arrowing and does not fire for the current value", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    const trigger = screen.getByRole("button", { name: "Destination" });

    await user.click(trigger);
    await user.keyboard("{Enter}");
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    await user.keyboard(" ");
    await user.keyboard("{ArrowDown}");
    await user.keyboard(" ");
    expect(onChange).toHaveBeenCalledWith("AGC");
  });

  it("closes on an outside mousedown without changing the value", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <div>
        <Harness onChange={onChange} />
        <button type="button">outside</button>
      </div>
    );
    const trigger = screen.getByRole("button", { name: "Destination" });
    await user.click(trigger);
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    fireEvent.mouseDown(screen.getByRole("button", { name: "outside" }));
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("does not open when disabled or when there are no options", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Harness disabled />);
    const disabledTrigger = screen.getByRole("button", { name: "Destination" });
    expect(disabledTrigger).toBeDisabled();
    await user.click(disabledTrigger);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    rerender(
      <DropdownSelect id="empty" ariaLabel="Empty" value="" options={[]} onChange={() => {}} />
    );
    const emptyTrigger = screen.getByRole("button", { name: "Empty" });
    expect(emptyTrigger).toBeDisabled();
    await user.click(emptyTrigger);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });
});
