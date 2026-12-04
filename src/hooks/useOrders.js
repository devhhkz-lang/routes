import { useEffect, useState } from 'react';
import { observeOrders } from '../services/orders';

export function useOrders(uid) {
  const [state,setState] = useState(null);
  useEffect(() => {
    if (!uid) return;
    return observeOrders(uid, orders => setState({uid,orders}), error => setState({uid,error:error.message}));
  },[uid]);
  return state?.uid === uid ? state : {loading:true};
}
