import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import i18n from "@/lib/i18n";
import { CelebrationFields } from "@/features/celebrations/CelebrationFields";
import { celebrationSchema, type CelebrationForm } from "@/features/celebrations/schema";
import { defaultCelebrationValues } from "@/features/celebrations/NewCelebrationPage";

function Harness() {
  const form = useForm<CelebrationForm>({ resolver: zodResolver(celebrationSchema), defaultValues: defaultCelebrationValues() });
  return <CelebrationFields form={form} step={0} />;
}

describe("celebration type: other", () => {
  it("shows a box to write your own type only when Otra celebración is picked", async () => {
    await i18n.changeLanguage("es");
    render(<Harness />);
    expect(screen.queryByLabelText("Escribe el tipo de celebración")).toBeNull();
    fireEvent.click(screen.getByText("Otra celebración"));
    const box = await screen.findByLabelText("Escribe el tipo de celebración");
    fireEvent.change(box, { target: { value: "Fiesta de Navidad de la firma" } });
    expect((box as HTMLInputElement).value).toBe("Fiesta de Navidad de la firma");
    fireEvent.click(screen.getByText("Evento de empresa"));
    expect(screen.queryByLabelText("Escribe el tipo de celebración")).toBeNull();
  });
});
