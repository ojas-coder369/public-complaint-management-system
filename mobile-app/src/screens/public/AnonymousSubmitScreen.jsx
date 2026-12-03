import React from 'react'
import SubmitComplaintScreen from '../shared/SubmitComplaintScreen'

const AnonymousSubmitScreen = (props) => (
  <SubmitComplaintScreen {...props} isAnonymousMode={true} />
)

export default AnonymousSubmitScreen
