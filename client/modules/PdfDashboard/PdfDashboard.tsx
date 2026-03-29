"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { jobApi, JobInfo } from "@/lib/api";
import PdfDashboardTable from "./components/PdfDashboardTable";

export function PdfDashboard() {
  const [text, setText] = useState("");
  const [jobs, setJobs] = useState<JobInfo[]>([]);
  const [loading, setLoading] = useState(false);

  // Fetch initial history
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const history = await jobApi.getAllJobs();
        setJobs(history);
      } catch (error) {
        console.error("Failed to load job history", error);
      }
    };
    fetchHistory();
  }, []);

  // Polling
  useEffect(() => {
    const fetchActiveJobs = async () => {
      const pendingJobs = jobs.filter((job) => job.status === "pending");
      if (pendingJobs.length === 0) return;

      const results = await Promise.all(
        pendingJobs.map(async (job) => {
          try {
            return await jobApi.getJobStatus(job.jobId);
          } catch (e) {
            console.error("Failed to poll", e);
            return job;
          }
        })
      );

      setJobs((prevJobs) =>
        prevJobs.map((prevJob) => {
          const updated = results.find((r) => r.jobId === prevJob.jobId);
          return updated || prevJob;
        })
      );
    };

    const interval = setInterval(fetchActiveJobs, 3000);
    return () => clearInterval(interval);
  }, [jobs]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    setLoading(true);
    try {
      const newJob = await jobApi.createPdfJob(text);
      setJobs((prev) => [newJob, ...prev]);
      setText("");
    } catch (error) {
      console.error("Failed to create job", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <Card>
        <form onSubmit={handleSubmit}>
          <CardHeader>
            <CardTitle>Создать новый документ</CardTitle>
            <CardDescription className="mb-3">Введите текст, который будет напечатан в файле.</CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="Напишите что-нибудь важное..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="min-h-[120px]"
            />
          </CardContent>
          <CardFooter className="flex justify-end">
            <Button type="submit" disabled={loading || !text.trim()}>
              {loading ? "Отправка..." : "Сгенерировать PDF"}
            </Button>
          </CardFooter>
        </form>
      </Card>

      {jobs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>История задач</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border overflow-hidden">
              <PdfDashboardTable jobs={jobs}/>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
