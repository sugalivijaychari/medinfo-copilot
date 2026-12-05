// Slide 12: where it runs, and what each AWS service is for.
import { Canvas, Node, Tag, Wire, Wires, Zone, type Tone } from "../diagram";
import { Slide } from "../Slide";

const API_MIDDLE = 235; // the height at which arrows leave the API container
const SERVICE_STEP = 99;
const SERVICES: { name: string; does: string; tone: Tone }[] = [
  { name: "ECR", does: "the server pulls its container image", tone: "plain" },
  { name: "Parameter Store", does: "API key and signing secret, encrypted", tone: "plain" },
  { name: "SES", does: "sends the code and approval emails", tone: "plain" },
  { name: "Claude API", does: "outside AWS, over HTTPS", tone: "model" },
];

export function AwsSlide() {
  return (
    <Slide
      section="Deployment"
      title="AWS: a CDN in front, one small server behind, defined as code"
      legend={["code", "model", "store", "outside"]}
      caption="The server can also answer visitors by itself. The site ran that way while AWS verified the account, then moved to the CDN with no downtime."
    >
      <Canvas height={410}>
        <Zone at={[456, 150]} size={[300, 250]} label="EC2 server · Mumbai · 2 CPUs, 2 GB" />
        <Wires>
          <Wire points={[[140, 202], [196, 202]]} />
          <Wire points={[[396, 180], [430, 180], [430, 65], [470, 65]]} />
          <Wire points={[[396, API_MIDDLE], [476, API_MIDDLE]]} />
          {SERVICES.map((service, index) => {
            const middle = index * SERVICE_STEP + 37;
            return <Wire key={service.name} points={[[736, API_MIDDLE], [812, API_MIDDLE], [812, middle], [870, middle]]} />;
          })}
        </Wires>
        <Node at={[0, 160]} size={[140, 84]} tone="outside" icon="person" title="Visitor" />
        <Node at={[196, 150]} size={[200, 104]} icon="cloud" title="CloudFront" sub="the CDN: HTTPS and the one public address" />
        <Tag at={[430, 126]}>the interface</Tag>
        <Tag at={[427, 218]}>/api/*</Tag>
        <Node at={[470, 20]} size={[230, 90]} tone="store" icon="database" title="S3 bucket" sub="the built interface, private" />

        <Node at={[476, 190]} size={[260, 90]} tone="code" icon="server" title="API container" sub="FastAPI, with the search index in memory" />
        <Node at={[476, 296]} size={[260, 84]} tone="store" icon="database" title="Disk" sub="the SQLite file and the label PDFs" />

        {SERVICES.map((service, index) => (
          <Node key={service.name} at={[870, index * SERVICE_STEP]} size={[282, 74]} tone={service.tone} title={service.name} sub={service.does} />
        ))}

        <Node at={[0, 296]} size={[396, 104]} align="left" icon="code" title="Terraform, and one release script" sub="About 20 resources created or removed by one command. No SSH port: commands arrive through Session Manager." />
      </Canvas>
    </Slide>
  );
}
