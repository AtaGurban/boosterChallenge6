import Container from "@/entities/Container/Container";
import { PdfDashboard } from "@/modules/PdfDashboard/PdfDashboard";

export default function Home() {
  return (
    <Container>
      <main className=" py-4 md:p-8 space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Генератор PDF</h1>
          <p className="text-muted-foreground ">
            Введите текст и он будет отправлен на фоновую генерацию PDF.
          </p>
        </div>

        <PdfDashboard />
      </main>
    </Container>
  );
}
