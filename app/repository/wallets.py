from decimal import Decimal

from sqlalchemy.orm import Session

from app.enum import CurrencyEnum
from app.models import Wallet


def get_all_wallets(db: Session, user_id: int) -> list[type[Wallet]]:
    return db.query(Wallet).filter(Wallet.user_id == user_id).all()


def create_wallet(db: Session, user_id: int, wallet_name: str, amount: Decimal, currency: CurrencyEnum) -> Wallet:
    wallet = Wallet(name=wallet_name, balance=amount, user_id=user_id, currency=currency)
    db.add(wallet)
    db.flush()

    return wallet


def is_wallet_exist(db: Session, user_id: int, wallet_name: str) -> bool:
    return db.query(Wallet).filter(Wallet.name == wallet_name, Wallet.user_id == user_id).first() is not None


def get_wallet_balance_by_name(db: Session, user_id: int, wallet_name: str) -> tuple[Decimal, CurrencyEnum]:
    wallet = db.query(Wallet.balance, Wallet.currency).filter(Wallet.name == wallet_name, Wallet.user_id == user_id).first()
    return wallet.balance, wallet.currency


def add_income(db: Session, user_id: int, wallet_name: str, amount: Decimal) -> type[Wallet]:
    wallet = db.query(Wallet).filter(Wallet.name == wallet_name, Wallet.user_id == user_id).first()
    wallet.balance += amount

    return wallet


def add_expense(db: Session, user_id: int, wallet_name: str, amount: Decimal) -> type[Wallet]:
    wallet = db.query(Wallet).filter(Wallet.name == wallet_name, Wallet.user_id == user_id).first()
    wallet.balance -= amount

    return wallet


def get_wallet_by_id(db: Session, user_id: int, wallet_id: int) -> type[Wallet]:
    return db.query(Wallet).filter(Wallet.id == wallet_id, Wallet.user_id == user_id).scalar()
