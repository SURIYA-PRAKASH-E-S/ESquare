from django.db import migrations, models
from django.utils import timezone


def backfill_missing_order_timestamps(apps, schema_editor):
    Order = apps.get_model("app", "Order")
    Order.objects.using(schema_editor.connection.alias).filter(createdAt__isnull=True).update(
        createdAt=timezone.now()
    )


class Migration(migrations.Migration):

    dependencies = [
        ("app", "0002_alter_order_shippingprice_alter_order_taxprice_and_more"),
    ]

    operations = [
        migrations.RunPython(backfill_missing_order_timestamps, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="order",
            name="createdAt",
            field=models.DateTimeField(auto_now_add=True),
        ),
    ]
