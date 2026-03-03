import ReactDOM from 'react-dom/client'
import { RedocStandalone } from 'redoc'

import './styles.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <RedocStandalone
    specUrl="/openapi.yaml"
    options={{
      expandResponses: '200,201',
      hideDownloadButton: false,
      nativeScrollbars: true,
      requiredPropsFirst: true,
      sortPropsAlphabetically: true,
      theme: {
        colors: {
          primary: {
            main: '#0f172a',
          },
        },
      },
    }}
  />,
)
