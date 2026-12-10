// Slide 12: where it runs, and what each AWS service is for.
import { Canvas, Node, Tag, Wire, Wires, Zone, type Tone } from "../diagram";
import { INFRASTRUCTURE } from "../facts";
import { Slide } from "../Slide";

const API_MIDDLE = 235; // the height at which arrows leave the function
const SERVICE_STEP = 84;
const SERVICE_HEIGHT = 70;
const SERVICES: { name: string; does: string; tone: Tone }[] = [
  { name: "S3 labels bucket", does: "the label PDFs, private", tone: "store" },
  { name: "ECR", does: "the function's container image", tone: "plain" },
  { name: "Parameter Store", does: "API key and signing secret, encrypted", tone: "plain" },
  { name: "SES", does: "sends the code and approval emails", tone: "plain" },
  { name: "Claude API", does: "outside AWS, over HTTPS", tone: "model" },
];

export function AwsSlide() {
  return (
    <Slide
      section="Deployment"
      title="AWS: a CDN in front, a function behind it, defined as code"
      legend={["code", "model", "store", "outside"]}
      caption={`Nothing runs between requests: the function starts when one arrives. The always-on server it replaced cost about ${INFRASTRUCTURE.serverCostPerDay} a day.`}
    >
      <Canvas height={410}>
        <Zone at={[456, 150]} size={[300, 250]} label="Serverless · Mumbai" />
        <Wires>
          <Wire points={[[140, 202], [196, 202]]} />
          <Wire points={[[396, 180], [430, 180], [430, 65], [470, 65]]} />
          <Wire points={[[396, API_MIDDLE], [476, API_MIDDLE]]} />
          <Wire points={[[606, 280], [606, 296]]} />
          {SERVICES.map((service, index) => {
            const middle = index * SERVICE_STEP + SERVICE_HEIGHT / 2;
            return <Wire key={service.name} points={[[736, API_MIDDLE], [812, API_MIDDLE], [812, middle], [870, middle]]} />;
          })}
        </Wires>
        <Node at={[0, 160]} size={[140, 84]} tone="outside" icon="person" title="Visitor" />
        <Node at={[196, 150]} size={[200, 104]} icon="cloud" title="CloudFront" sub="the CDN: HTTPS and the one public address" />
        <Tag at={[430, 126]}>the interface</Tag>
        <Tag at={[427, 218]}>/api/*</Tag>
        <Node at={[470, 20]} size={[230, 90]} tone="store" icon="database" title="S3 bucket" sub="the built interface, private" />

        <Node at={[476, 190]} size={[260, 90]} tone="code" icon="code" title="Lambda function" sub="the API's image, started per request" />
        <Node at={[476, 296]} size={[260, 84]} tone="store" icon="database" title="Aurora DSQL" sub="the tables; no password, an IAM role" />

        {SERVICES.map((service, index) => (
          <Node key={service.name} at={[870, index * SERVICE_STEP]} size={[282, SERVICE_HEIGHT]} tone={service.tone} title={service.name} sub={service.does} />
        ))}

        <Node at={[0, 296]} size={[396, 104]} align="left" icon="code" title="Terraform, and one release script" sub={`${INFRASTRUCTURE.resources} resources created or removed by one command. No server to patch and no SSH port.`} />
      </Canvas>
    </Slide>
  );
}
