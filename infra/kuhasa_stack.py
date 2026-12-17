from pathlib import Path
from aws_cdk import (
    CfnOutput,
    Duration,
    RemovalPolicy,
    Stack,
    aws_apigatewayv2 as apigwv2,
    aws_apigatewayv2_integrations as integrations,
    aws_dynamodb as dynamodb,
    aws_events as events,
    aws_events_targets as targets,
    aws_iam as iam,
    aws_lambda as _lambda,
    aws_sns as sns,
    aws_sns_subscriptions as subs,
)
from constructs import Construct


class KuhasaStack(Stack):
    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        table = dynamodb.Table(
            self,
            "KuhasaTable",
            partition_key=dynamodb.Attribute(name="PK", type=dynamodb.AttributeType.STRING),
            sort_key=dynamodb.Attribute(name="SK", type=dynamodb.AttributeType.STRING),
            billing_mode=dynamodb.BillingMode.PAY_PER_REQUEST,
            removal_policy=RemovalPolicy.DESTROY,
        )

        topic = sns.Topic(self, "KuhasaAlertsTopic", display_name="KUHASA Fog Shield Alerts")
        alert_email = self.node.try_get_context("alert_email")
        if alert_email:
            topic.add_subscription(subs.EmailSubscription(alert_email))

        backend_dir = str(Path(__file__).resolve().parent.parent / "backend")

        api_fn = _lambda.DockerImageFunction(
            self,
            "KuhasaApiFunction",
            code=_lambda.DockerImageCode.from_image_asset(backend_dir),
            timeout=Duration.seconds(30),
            memory_size=512,
            environment={
                "TABLE_NAME": table.table_name,
                "TOPIC_ARN": topic.topic_arn,
                "BEDROCK_REGION": self.region,
                "MODEL_ID": "amazon.nova-lite-v1:0",
            },
        )

        worker_fn = _lambda.DockerImageFunction(
            self,
            "KuhasaWorkerFunction",
            code=_lambda.DockerImageCode.from_image_asset(
                backend_dir, cmd=["handler.lambda_handler"]
            ),
            timeout=Duration.seconds(30),
            memory_size=512,
            environment={
                "TABLE_NAME": table.table_name,
                "TOPIC_ARN": topic.topic_arn,
                "BEDROCK_REGION": self.region,
                "MODEL_ID": "amazon.nova-lite-v1:0",
            },
        )

        for fn in (api_fn, worker_fn):
            table.grant_read_write_data(fn)
            topic.grant_publish(fn)
            fn.add_to_role_policy(
                iam.PolicyStatement(
                    actions=["bedrock:InvokeModel", "bedrock:Converse"],
                    resources=["*"],
                )
            )

        events.Rule(
            self,
            "KuhasaPeriodicEval",
            schedule=events.Schedule.rate(Duration.minutes(5)),
            targets=[targets.LambdaFunction(worker_fn)],
        )

        http_api = apigwv2.HttpApi(
            self,
            "KuhasaHttpApi",
            cors_preflight=apigwv2.CorsPreflightOptions(
                allow_origins=["*"],
                allow_methods=[apigwv2.CorsHttpMethod.ANY],
                allow_headers=["*"],
            ),
        )
        http_api.add_routes(
            path="/{proxy+}",
            methods=[apigwv2.HttpMethod.ANY],
            integration=integrations.HttpLambdaIntegration("ApiIntegration", api_fn),
        )

        CfnOutput(self, "ApiUrl", value=http_api.api_endpoint)
        CfnOutput(self, "TableName", value=table.table_name)
        CfnOutput(self, "TopicArn", value=topic.topic_arn)
