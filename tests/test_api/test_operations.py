from decimal import Decimal

from sqlalchemy import text

from app.enum import CurrencyEnum
from app.models import User, Wallet


def create_user(db_session, login="test"):
    user = User(login=login)
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


def create_wallet(db_session, user, name="card", balance=200, currency=CurrencyEnum.RUB):
    wallet = Wallet(
        name=name,
        balance=Decimal(str(balance)),
        user_id=user.id,
        currency=currency,
    )
    db_session.add(wallet)
    db_session.commit()
    db_session.refresh(wallet)
    return wallet


def auth_headers(login="test"):
    return {"Authorization": f"Bearer {login}"}


def test_check_db(db_session, client):
    database_name = db_session.execute(text("SELECT current_database()")).scalar_one()

    assert database_name == "wallet_test_db"


def test_add_expense_success(db_session, client):
    user = create_user(db_session)
    wallet = create_wallet(db_session, user)

    response = client.post(
        "/api/v1/operations/expense",
        json={
            "wallet_name": "card",
            "amount": 50.0,
            "description": "food",
        },
        headers=auth_headers(),
    )

    assert response.status_code == 200
    data = response.json()
    assert data["wallet_id"] == wallet.id
    assert data["type"] == "expense"
    assert Decimal(data["amount"]) == Decimal("50")
    assert data["currency"] == "rub"
    assert data["category"] == "food"

    db_session.refresh(wallet)
    assert wallet.balance == Decimal("150")


def test_add_income_success(db_session, client):
    user = create_user(db_session)
    wallet = create_wallet(db_session, user)

    response = client.post(
        "/api/v1/operations/income",
        json={
            "wallet_name": "card",
            "amount": 75.5,
            "description": "salary",
        },
        headers=auth_headers(),
    )

    assert response.status_code == 200
    data = response.json()
    assert data["wallet_id"] == wallet.id
    assert data["type"] == "income"
    assert Decimal(data["amount"]) == Decimal("75.5")
    assert data["category"] == "salary"

    db_session.refresh(wallet)
    assert wallet.balance == Decimal("275.5")


def test_add_expense_negative_amount(db_session, client):
    user = create_user(db_session)
    create_wallet(db_session, user)

    response = client.post(
        "/api/v1/operations/expense",
        json={
            "wallet_name": "card",
            "amount": -100.0,
            "description": "food",
        },
        headers=auth_headers(),
    )

    assert response.status_code == 422


def test_add_expense_empty_name(db_session, client):
    user = create_user(db_session)
    create_wallet(db_session, user)

    response = client.post(
        "/api/v1/operations/expense",
        json={
            "wallet_name": "   ",
            "amount": 100.0,
            "description": "food",
        },
        headers=auth_headers(),
    )

    assert response.status_code == 422


def test_add_expense_wallet_not_exist(db_session, client):
    create_user(db_session)

    response = client.post(
        "/api/v1/operations/expense",
        json={
            "wallet_name": "card",
            "amount": 100.0,
            "description": "food",
        },
        headers=auth_headers(),
    )

    assert response.status_code == 404


def test_add_expense_unauthorized(db_session, client):
    response = client.post(
        "/api/v1/operations/expense",
        json={
            "wallet_name": "card",
            "amount": 100.0,
            "description": "food",
        },
        headers=auth_headers(login="unknown"),
    )

    assert response.status_code == 401


def test_add_expense_not_enough_money(db_session, client):
    user = create_user(db_session)
    create_wallet(db_session, user)

    response = client.post(
        "/api/v1/operations/expense",
        json={
            "wallet_name": "card",
            "amount": 250.0,
            "description": "food",
        },
        headers=auth_headers(),
    )

    assert response.status_code == 400


def test_get_operations_accepts_filter_arguments(db_session, client):
    user = create_user(db_session)
    wallet = create_wallet(db_session, user)

    create_response = client.post(
        "/api/v1/operations/income",
        json={
            "wallet_name": "card",
            "amount": 25.0,
            "description": "test",
        },
        headers=auth_headers(),
    )
    assert create_response.status_code == 200

    response = client.get(
        "/api/v1/operations",
        params={
            "wallet_id": wallet.id,
            "date_from": "2020-01-01T00:00:00",
            "date_to": "2099-01-01T00:00:00",
        },
        headers=auth_headers(),
    )

    assert response.status_code == 200
    assert len(response.json()) == 1


def test_transfer_between_wallets(db_session, client):
    user = create_user(db_session)
    source = create_wallet(db_session, user, name="card", balance=200)
    target = create_wallet(db_session, user, name="savings", balance=50)

    response = client.post(
        "/api/v1/operations/transfer",
        json={
            "from_wallet_id": source.id,
            "to_wallet_id": target.id,
            "amount": 30.0,
        },
        headers=auth_headers(),
    )

    assert response.status_code == 200
    data = response.json()
    assert data["wallet_id"] == target.id
    assert data["type"] == "transfer"
    assert Decimal(data["amount"]) == Decimal("30")

    db_session.refresh(source)
    db_session.refresh(target)
    assert source.balance == Decimal("170")
    assert target.balance == Decimal("80")
