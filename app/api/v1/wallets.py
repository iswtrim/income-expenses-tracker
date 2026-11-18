from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.dependency import get_db, get_current_user
from app.models import User
from app.schemas import CreateWalletRequest, WalletResponse
from app.service import wallets as wallets_service

router = APIRouter()


@router.get('/balance')
async def get_balance(wallet_name: str | None = None, db: Session = Depends(get_db),
                current_user: User = Depends(get_current_user)):
    return await wallets_service.get_balance(db, current_user, wallet_name)


@router.post('/wallets', response_model=WalletResponse)
def create_wallet(wallet: CreateWalletRequest, db: Session = Depends(get_db),
                  current_user: User = Depends(get_current_user)):
    return wallets_service.create_wallet(db, current_user, wallet)


@router.get('/wallets', response_model=list[WalletResponse])
def get_wallets(db: Session = Depends(get_db),
                current_user: User = Depends(get_current_user)):
    return wallets_service.get_all_wallets(db, current_user)