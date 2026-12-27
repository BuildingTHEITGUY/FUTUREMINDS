// Accessible typed-answer field. Enter submits. The same mount is used by a
// normal round and by a Leader Mission question step.

import { typedHelp, typedInputMode } from "./typed-answer.js";

export const EMPTY_TYPED_PROMPT = "Type your answer first";

export function typedValueIsBlank(value) {
    return String(value ?? "").trim() === "";
}

export function mountTyped(doc, container, question, { onSubmit, idPrefix = "typed" }) {
    const form = doc.createElement("form");
    form.className = "typed-form";
    form.noValidate = true;

    const label = doc.createElement("label");
    label.className = "typed-label";
    label.htmlFor = `${idPrefix}-answer`;
    label.textContent = "Your answer";

    const input = doc.createElement("input");
    input.id = `${idPrefix}-answer`;
    input.className = "typed-input";
    input.type = "text";
    input.name = "typed-answer";
    input.autocomplete = "off";
    input.autocapitalize = "off";
    input.spellcheck = false;
    input.inputMode = typedInputMode(question);

    const prompt = doc.createElement("p");
    prompt.id = `${idPrefix}-prompt`;
    prompt.className = "typed-prompt";
    prompt.setAttribute("aria-live", "polite");

    const describedBy = [question.describeId, prompt.id].filter(Boolean).join(" ");
    input.setAttribute("aria-describedby", describedBy);

    const check = doc.createElement("button");
    check.type = "submit";
    check.className = "btn-option typed-check";
    check.dataset.typedKey = "check";
    check.textContent = "Check";

    form.append(label, input, prompt, check);
    container.replaceChildren(form);

    let locked = false;

    function clearPrompt() {
        prompt.textContent = "";
    }

    function askForAnswer() {
        prompt.textContent = EMPTY_TYPED_PROMPT;
        input.focus();
    }

    function submit() {
        if (locked || input.disabled) return;
        if (typedValueIsBlank(input.value)) {
            askForAnswer();
            return;
        }
        clearPrompt();
        onSubmit(input.value);
    }

    input.addEventListener("input", () => {
        if (!typedValueIsBlank(input.value)) clearPrompt();
    });

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        submit();
    });

    return {
        help: typedHelp(question),
        focus() {
            input.focus();
        },
        value() {
            return input.value;
        },
        askForAnswer,
        lock() {
            locked = true;
            input.disabled = true;
            check.disabled = true;
        },
        unlock() {
            locked = false;
            input.disabled = false;
            check.disabled = false;
        },
        mark(kind) {
            input.classList.toggle("correct", kind === "correct");
            input.classList.toggle("wrong", kind === "wrong");
            input.setAttribute("aria-invalid", kind === "wrong" ? "true" : "false");
        },
        setDisabled(disabled) {
            input.disabled = disabled || locked;
            check.disabled = disabled || locked;
        },
    };
}
