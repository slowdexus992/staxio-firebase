import { type Warehouse } from '../types';

// Data transcribed from images IMG_4895 (W1) and IMG_4894 (W2), then updated with user feedback.
export const WAREHOUSE_DATA: Warehouse[] = [
  {
    id: 'W1',
    name: 'Warehouse 1',
    layout: [
      { id: 'A', row1: [{ id: 'A1', levels: 2 }, { id: 'A3', levels: 2 }, { id: 'A5', levels: 2 }, { id: 'A7', levels: 2 }, { id: 'A9', levels: 2 }, { id: 'A11', levels: 2 }, { id: 'A13', levels: 2 }], row2: [{ id: 'A2', levels: 2 }, { id: 'A4', levels: 2 }, { id: 'A6', levels: 2 }, { id: 'A8', levels: 2 }] },
      { id: 'B', row1: [{ id: 'B1', levels: 2 }, { id: 'B3', levels: 2 }, { id: 'B5', levels: 2 }, { id: 'B7', levels: 2 }, { id: 'B9', levels: 2 }, { id: 'B11', levels: 2 }], row2: [] },
      { id: 'C', row1: [{ id: 'C1', levels: 2 }, { id: 'C3', levels: 2 }, { id: 'C5', levels: 2 }, { id: 'C7', levels: 2 }, { id: 'C9', levels: 2 }, { id: 'C11', levels: 2 }, { id: 'C13', levels: 2 }, { id: 'C15', levels: 2 }], row2: [{ id: 'C2', levels: 2 }, { id: 'C4', levels: 2 }, { id: 'C6', levels: 2 }, { id: 'C8', levels: 2 }, { id: 'C10', levels: 2 }, { id: 'C12', levels: 2 }, { id: 'C14', levels: 2 }, { id: 'C16', levels: 2 }, { id: 'C18', levels: 2 }, { id: 'C20', levels: 2 }, { id: 'C22', levels: 2 }, { id: 'C24', levels: 2 }] },
      { id: 'D', row1: [{ id: 'D1', levels: 2 }, { id: 'D3', levels: 2 }, { id: 'D5', levels: 2 }, { id: 'D7', levels: 2 }, { id: 'D9', levels: 2 }, { id: 'D11', levels: 2 }, { id: 'D13', levels: 2 }, { id: 'D15', levels: 2 }], row2: [{ id: 'D2', levels: 2 }, { id: 'D4', levels: 2 }, { id: 'D6', levels: 2 }, { id: 'D8', levels: 2 }, { id: 'D10', levels: 2 }] },
    ]
  },
  {
    id: 'W2',
    name: 'Warehouse 2',
    layout: [
      { id: 'E', row1: [{ id: 'E1', levels: 3 }, { id: 'E3', levels: 3 }, { id: 'E5', levels: 3 }, { id: 'E7', levels: 3 }], row2: [{ id: 'E2', levels: 3 }, { id: 'E4', levels: 3 }, { id: 'E6', levels: 3 }, { id: 'E8', levels: 3 }] },
      { id: 'F', row1: [{ id: 'F1', levels: 3 }, { id: 'F3', levels: 3 }, { id: 'F5', levels: 3 }, { id: 'F7', levels: 3 }], row2: [{ id: 'F2', levels: 3 }, { id: 'F4', levels: 3 }, { id: 'F6', levels: 3 }, { id: 'F8', levels: 3 }] },
      { id: 'H', row1: [], row2: [{ id: 'H2', levels: 3 }, { id: 'H4', levels: 3 }, { id: 'H6', levels: 3 }, { id: 'H8', levels: 3 }] },
    ]
  }
];