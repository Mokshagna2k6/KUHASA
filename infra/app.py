#!/usr/bin/env python3
import os
import aws_cdk as cdk
from kuhasa_stack import KuhasaStack

app = cdk.App()
KuhasaStack(
    app,
    "KuhasaFogShieldStack",
    env=cdk.Environment(
        account=os.getenv("CDK_DEFAULT_ACCOUNT"),
        region=os.getenv("CDK_DEFAULT_REGION", "us-east-1"),
    ),
)
app.synth()
