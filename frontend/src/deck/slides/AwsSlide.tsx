// Slide 12: where it runs, and what each AWS service is for.
import { Box, Slide, Takeaway } from "../parts";

const SERVICES = [
  ["S3", "The built interface, as a private bucket"],
  ["ECR", "The API's container image"],
  ["SES", "Verification and approval emails, DKIM-signed"],
  ["Parameter Store", "The API key and signing secret, encrypted"],
  ["IAM role", "Pull the image, read two secrets, send mail. Nothing else"],
  ["Session Manager", "Commands reach the server with no SSH port open"],
];

export function AwsSlide() {
  return (
    <Slide section="Deployment" title="Running on AWS, defined as code in Terraform">
      <div className="grid grid-cols-[1.05fr_1fr] gap-8">
        <div>
          <Box name="Visitor's browser" tone="outside" />
          <div className="py-1.5 pl-6 text-[15px] text-slate-500">↓ HTTPS to a fixed address (an Elastic IP)</div>
          <div className="rounded-2xl border-2 border-accent/50 bg-accent-soft/60 p-4">
            <div className="text-[14px] font-semibold uppercase tracking-wider text-accent">
              One EC2 server · Mumbai · 2 CPUs, 2 GB
            </div>
            <div className="mt-2.5 space-y-2.5">
              <Box name="Caddy web server" detail="Gets and renews its own HTTPS certificate. Serves the built interface." />
              <div className="pl-6 text-[15px] text-slate-500">↓ /api/* passed through, unbuffered so answers stream</div>
              <Box name="API container" detail="FastAPI, the search index in memory, SQLite and label PDFs on the server's disk." />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 content-start gap-3">
          {SERVICES.map(([name, role]) => (
            <Box key={name} name={name} detail={role} />
          ))}
        </div>
      </div>
      <div className="mt-5">
        <Takeaway>
          About 20 resources live in Terraform files, so one command creates or removes everything and one script
          releases a change. The design puts a CDN (CloudFront) and S3 in front; one setting switches between that
          and the server answering directly.
        </Takeaway>
      </div>
    </Slide>
  );
}
