
from botocore.config import Config
from botocore.exceptions import ClientError
import boto3

from app.core.config import settings
from app.services.storage.base import StorageBackend


class NeonStorage(StorageBackend):

    def __init__(self) -> None:
        required = {
            "AWS_ENDPOINT_URL_S3": settings.AWS_ENDPOINT_URL_S3,
            "AWS_ACCESS_KEY_ID": settings.AWS_ACCESS_KEY_ID,
            "AWS_SECRET_ACCESS_KEY": settings.AWS_SECRET_ACCESS_KEY,
            "S3_BUCKET": settings.S3_BUCKET,
        }

        missing = [
            name for name, value in required.items()
            if not value
        ]

        if missing:
            raise ValueError(
                "Configuration Neon manquante : "
                + ", ".join(missing)
            )

        self.bucket = settings.S3_BUCKET

        self.client = boto3.client(
            "s3",
            endpoint_url=settings.AWS_ENDPOINT_URL_S3,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=settings.AWS_REGION,
            config=Config(
                signature_version="s3v4",
                retries={"max_attempts": 3, "mode": "standard"},
            ),
        )

    def save(self, key: str, content: bytes) -> None:
        self.client.put_object(
            Bucket=self.bucket,
            Key=key,
            Body=content,
        )

    def read(self, key: str) -> bytes:
        try:
            response = self.client.get_object(
                Bucket=self.bucket,
                Key=key,
            )
            return response["Body"].read()

        except ClientError as exc:
            code = exc.response.get("Error", {}).get("Code")

            if code in ("NoSuchKey", "404", "NotFound"):
                raise FileNotFoundError(key) from None

            raise

    def delete(self, key: str) -> None:
        self.client.delete_object(
            Bucket=self.bucket,
            Key=key,
        )

    def delete_prefix(self, prefix: str) -> None:
        paginator = self.client.get_paginator("list_objects_v2")

        for page in paginator.paginate(
            Bucket=self.bucket,
            Prefix=prefix.rstrip("/") + "/",
        ):
            objects = [
                {"Key": obj["Key"]}
                for obj in page.get("Contents", [])
            ]

            # S3 accepte au maximum 1000 objets par suppression.
            for start in range(0, len(objects), 1000):
                batch = objects[start:start + 1000]

                if batch:
                    self.client.delete_objects(
                        Bucket=self.bucket,
                        Delete={"Objects": batch},
                    )

    def total_size(self, prefix: str) -> int:
        paginator = self.client.get_paginator("list_objects_v2")
        total = 0

        for page in paginator.paginate(
            Bucket=self.bucket,
            Prefix=prefix.rstrip("/") + "/",
        ):
            total += sum(
                obj["Size"]
                for obj in page.get("Contents", [])
            )

        return total
