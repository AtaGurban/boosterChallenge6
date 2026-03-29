import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { API_HOST, JobInfo } from "@/lib/api";

const getStatusBadge = (status: JobInfo["status"]) => {
  switch (status) {
    case "pending":
      return (
        <Badge variant="secondary" className="animate-pulse">
          В очереди
        </Badge>
      );
    case "completed":
      return (
        <Badge variant="default" className="bg-green-600 hover:bg-green-700">
          Готово
        </Badge>
      );
    case "failed":
      return <Badge variant="destructive">Ошибка</Badge>;
  }
};

interface PdfDashboardTableProps {
  jobs: JobInfo[];
}

const PdfDashboardTable = ({ jobs }: PdfDashboardTableProps) => {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[120px]">ID Задачи</TableHead>
          <TableHead>Статус</TableHead>
          <TableHead>Время</TableHead>
          <TableHead className="text-right">Файл / Ошибка</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {jobs.map((job) => (
          <TableRow key={job.jobId}>
            <TableCell
              className="font-mono text-xs max-w-[120px] truncate"
              title={job.jobId}
            >
              {job.jobId}
            </TableCell>
            <TableCell>{getStatusBadge(job.status)}</TableCell>
            <TableCell className="text-muted-foreground text-sm">
              {new Date(job.createdAt).toLocaleTimeString()}
            </TableCell>
            <TableCell className="text-right">
              {job.status === "completed" && job.file.publicUrl ? (
                <a
                  href={`${API_HOST}${job.file.publicUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="text-blue-600 hover:text-blue-800 hover:underline font-medium text-sm transition-colors"
                >
                  Скачать PDF
                </a>
              ) : job.status === "failed" ? (
                <span
                  className="text-sm text-red-500 max-w-[200px] truncate inline-block"
                  title={job.error || ""}
                >
                  {job.error}
                </span>
              ) : (
                <span className="text-sm text-muted-foreground animate-pulse">
                  Ожидание...
                </span>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};

export default PdfDashboardTable;
