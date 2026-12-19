import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Spinner, DataGrid, SnapData } from '@link-loom/react-sdk';
import CheckIcon from '@mui/icons-material/Check';

const UserLogsPreview = ({ entities, setIsOpen, isPopupContext }) => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const columns = [
    {
      field: 'title',
      headerName: 'Title',
      flex: 1,
      minWidth: 100,
      renderCell: (params) => {
        return (
          <section className="veripass-w-100">
            <span>{params.row?.title}</span>
            <SnapData id="name" data={params.row?.id} alignment="between" variant="small" className="text-muted" />
          </section>
        );
      },
    },
    {
      field: 'date_creation',
      headerName: 'Timestamp',
      flex: 1,
      minWidth: 150,
      valueGetter: (params) => params.row?.date_creation,
      renderCell: (params) => {
        return <section className="veripass-w-100">{new Date(+params.row?.date_creation).toLocaleString()}</section>;
      },
    },
    {
      field: 'activity',
      headerName: 'Activity',
      flex: 1,
      minWidth: 150,
      renderCell: (params) => {
        return <section className="veripass-w-100">{params.row?.activity}</section>;
      },
    },
    {
      field: 'level',
      headerName: 'Level',
      flex: 1,
      minWidth: 150,
      valueGetter: (params) => params.row?.level?.title,
      renderCell: (params) => {
        return <section className="veripass-w-100">{params.row?.level?.title}</section>;
      },
    },
  ];

  const closeOnClick = async () => {
    setIsOpen(false);
  };

  useEffect(() => {
    setIsLoading(false);
  }, [entities]);

  return (
    <section className="card-body veripass-p-0">
      {isLoading ? (
        <Spinner />
      ) : (
        <>
          <DataGrid
            sx={{
              border: 'none',
            }}
            columns={columns}
            rows={entities}
            localeText={undefined}
            pageSizeOptions={[10, 20, 50, 100]}
            disableRowSelectionOnClick={true}
            initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
          />
        </>
      )}
      {isPopupContext && (
        <section className="veripass-d-flex veripass-justify-content-center veripass-mt-4 veripass-pb-3">
          <button
            title="Submit"
            type="submit"
            className="btn btn btn-white btn-action veripass-mx-2"
            onClick={closeOnClick}
          >
            <CheckIcon fontSize="small" /> Close
          </button>
        </section>
      )}
    </section>
  );
};

export default UserLogsPreview;
