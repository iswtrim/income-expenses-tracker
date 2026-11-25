from decimal import Decimal

import aiohttp

from app.enum import CurrencyEnum

FALLBACK_RATES: dict[tuple[CurrencyEnum, CurrencyEnum], Decimal] = {
    (CurrencyEnum.USD, CurrencyEnum.RUB): Decimal(str(95.0)),
    (CurrencyEnum.USD, CurrencyEnum.EUR): Decimal(str(0.92)),
    (CurrencyEnum.EUR, CurrencyEnum.RUB): Decimal(str(103.26)),
    (CurrencyEnum.EUR, CurrencyEnum.USD): Decimal(str(1.087)),
    (CurrencyEnum.RUB, CurrencyEnum.EUR): Decimal(str(0.0097)),
    (CurrencyEnum.RUB, CurrencyEnum.USD): Decimal(str(0.0105))
}


async def get_exchange_rate(base: CurrencyEnum, target: CurrencyEnum) -> Decimal:
    url = f'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/{base}.json'

    timeout = aiohttp.ClientTimeout(total=5)
    fallback_rate = FALLBACK_RATES.get((base, target), Decimal(1))

    try:
        async with aiohttp.ClientSession(timeout=timeout) as session, session.get(url) as response:
            response.raise_for_status()
            data = await response.json()

    except (aiohttp.ClientError, TimeoutError, ValueError):
        return fallback_rate

    if not isinstance(data, dict):
        return fallback_rate

    base_map = data.get(base, {})
    if not isinstance(base_map, dict):
        return fallback_rate

    rate = base_map.get(target)

    if isinstance(rate, (int, float)) and not isinstance(rate, bool):
        return Decimal(str(rate))

    return fallback_rate
